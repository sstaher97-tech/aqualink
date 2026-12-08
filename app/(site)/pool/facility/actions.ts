"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { BUCKET } from "@/lib/photos";

const back = (q: string): never => redirect(`/pool/facility?${q}`);
const ok = (t: string) => back(`ok=${encodeURIComponent(t)}`);
const err = (t: string) => back(`err=${encodeURIComponent(t)}`);
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

async function staffOf(facility: string) {
  const { supabase, user } = await currentUser();
  if (!user) redirect("/login?next=/pool/facility");
  const { data } = await supabase.rpc("is_staff_of", { fid: facility });
  return { supabase, allowed: data === true };
}

export async function saveFacility(form: FormData) {
  const id = String(form.get("id"));
  const { supabase, allowed } = await staffOf(id);
  if (!allowed) err("غير مصرّح لك بتعديل هذه المنشأة");
  const lanes = Number(form.get("lanes"));
  const { error } = await supabase.from("facilities").update({
    name: String(form.get("name") ?? "").trim(),
    wilaya_code: Number(form.get("wilaya_code")) || null,
    address: String(form.get("address") ?? "").trim() || null,
    opening_hours: String(form.get("opening_hours") ?? "").trim() || null,
    lanes: lanes >= 1 && lanes <= 20 ? lanes : null,
    description: String(form.get("description") ?? "").trim() || null,
    notice: String(form.get("notice") ?? "").trim() || null,
  }).eq("id", id);
  revalidatePath(`/pools/${id}`);
  if (error) err("تحقق من البيانات: الاسم مطلوب، والوصف حتى 800 حرف");
  ok("حُفظت بيانات المنشأة");
}

/** Photos arrive already resized in the browser. The server checks staff rights in the database, then stores them. */
export async function uploadPhotos(form: FormData) {
  const id = String(form.get("id"));
  const { supabase, allowed } = await staffOf(id);
  if (!allowed) err("غير مصرّح لك بإضافة صور لهذه المنشأة");
  const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) err("اختر صورة واحدة على الأقل");
  const { count } = await supabase.from("facility_photos").select("id", { count: "exact", head: true }).eq("facility_id", id);
  if ((count ?? 0) + files.length > 12) err("الحد الأقصى 12 صورة لكل منشأة");
  let admin;
  try { admin = supabaseAdmin(); } catch { err("رفع الصور يحتاج مفتاح الخادم SUPABASE_SERVICE_ROLE_KEY في Vercel"); }
  const store = admin!.storage.from(BUCKET);
  let done = 0;
  for (const f of files) {
    const ext = TYPES[f.type];
    if (!ext || f.size > 3 * 1024 * 1024) continue;
    const path = `${id}/${crypto.randomUUID()}.${ext}`;
    let up = await store.upload(path, f, { contentType: f.type, upsert: false });
    if (up.error && /bucket/i.test(up.error.message)) {
      await admin!.storage.createBucket(BUCKET, { public: true, fileSizeLimit: 5 * 1024 * 1024, allowedMimeTypes: Object.keys(TYPES) });
      up = await store.upload(path, f, { contentType: f.type, upsert: false });
    }
    if (up.error) continue;
    const { error } = await supabase.from("facility_photos").insert({ facility_id: id, path, sort: (count ?? 0) + done });
    if (error) { await store.remove([path]); continue; }
    done++;
  }
  revalidatePath(`/pools/${id}`); revalidatePath("/pool/facility");
  if (!done) err("لم تُرفع أي صورة. الصيغ المقبولة: JPG وPNG وWebP");
  ok(done === files.length ? `أُضيفت ${done} صورة` : `أُضيفت ${done} من ${files.length} صور`);
}

export async function deletePhoto(form: FormData) {
  const id = String(form.get("id")), photo = String(form.get("photo"));
  const { supabase, allowed } = await staffOf(id);
  if (!allowed) err("غير مصرّح لك");
  const { data } = await supabase.from("facility_photos").delete().eq("id", photo).eq("facility_id", id).select("path").maybeSingle();
  if (data?.path) { try { await supabaseAdmin().storage.from(BUCKET).remove([data.path]); } catch { /* row is gone; file cleanup best effort */ } }
  revalidatePath(`/pools/${id}`);
  ok("حُذفت الصورة");
}

export async function makeCover(form: FormData) {
  const id = String(form.get("id")), photo = String(form.get("photo"));
  const { supabase, allowed } = await staffOf(id);
  if (!allowed) err("غير مصرّح لك");
  await supabase.from("facility_photos").update({ sort: 1 }).eq("facility_id", id);
  await supabase.from("facility_photos").update({ sort: 0 }).eq("id", photo).eq("facility_id", id);
  revalidatePath(`/pools/${id}`);
  ok("أصبحت هذه الصورة صورة الغلاف");
}
