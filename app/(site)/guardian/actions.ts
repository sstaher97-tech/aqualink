"use server";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { newKidCode } from "@/lib/kidcode";
import { errorMessage } from "@/lib/i18n";
import { runRpc } from "@/lib/rpc";

/** Turns a setup or Auth failure into a message the operator can act on (no secrets included). */
function explain(e: unknown): string {
  const msg = (e as Error)?.message ?? String(e);
  console.error("child account error:", msg);
  if (/SUPABASE_SERVICE_ROLE_KEY is not configured/.test(msg)) return "مفتاح الخادم SUPABASE_SERVICE_ROLE_KEY غير موجود في Vercel (أضفه ثم Redeploy).";
  if (/invalid api key|invalid jwt|unauthorized|401|not allowed|forbidden/i.test(msg)) return "مفتاح الخادم في Vercel غير صحيح أو حُذف من Supabase. انسخ المفتاح السري الحالي من جديد.";
  if (/already been registered|already registered|exists/i.test(msg)) return "معرّف الدخول مستعمل من قبل.";
  if (/email/i.test(msg)) return `رفضت Supabase معرّف الدخول (${msg}).`;
  return `خطأ من الخادم (${msg.slice(0, 120)}).`;
}

export type Credentials = { ok: true; name: string; login: string; code: string } | { ok: false; error: string } | null;

/** Creates (or re-keys) the child's app account. The guardian check already happened in the database. */
async function issueAccount(child: { id: string; user_id: string | null; login_id: string }): Promise<string> {
  const admin = supabaseAdmin();
  const code = newKidCode();
  if (child.user_id) {
    const { error } = await admin.auth.admin.updateUserById(child.user_id, { password: code });
    if (error) throw error;
    return code;
  }
  const { data, error } = await admin.auth.admin.createUser({ email: child.login_id, password: code, email_confirm: true });
  if (error || !data.user) throw error ?? new Error("create failed");
  const { error: e2 } = await admin.rpc("attach_child_account", { p_child: child.id, p_user: data.user.id });
  if (e2) { await admin.auth.admin.deleteUser(data.user.id); throw e2; }
  return code;
}

export async function registerChild(_: Credentials, form: FormData): Promise<Credentials> {
  const { supabase, user } = await currentUser();
  if (!user) return { ok: false, error: "سجّل الدخول أولاً" };
  const name = String(form.get("full_name") ?? "").trim().slice(0, 80);
  const year = Number(form.get("birth_year"));
  if (name.length < 2) return { ok: false, error: "اكتب اسم الطفل" };
  const { data, error } = await supabase.rpc("register_child", {
    p_full_name: name, p_birth_year: year, p_medical: form.get("medical") === "on", p_consent: form.get("consent") === "on",
  }).single<{ child_id: string; member_no: string; login_id: string }>();
  if (error || !data) return { ok: false, error: errorMessage(error) };
  try {
    const code = await issueAccount({ id: data.child_id, user_id: null, login_id: data.login_id });
    revalidatePath("/guardian");
    return { ok: true, name, login: data.login_id, code };
  } catch (e) {
    revalidatePath("/guardian");
    return { ok: false, error: `سُجّل الطفل لكن تعذّر إنشاء حساب التطبيق: ${explain(e)} ثم اضغط «رمز دخول جديد» بجانبه.` };
  }
}

export async function resetChildCode(_: Credentials, form: FormData): Promise<Credentials> {
  const { supabase, user } = await currentUser();
  if (!user) return { ok: false, error: "سجّل الدخول أولاً" };
  const childId = String(form.get("child"));
  const { data: allowed } = await supabase.rpc("can_manage_child", { p_child: childId });
  if (allowed !== true) return { ok: false, error: "غير مصرّح لك بهذا الإجراء" };
  const { data: child } = await supabase.from("child_profiles").select("id, user_id, login_id, full_name").eq("id", childId).single();
  if (!child) return { ok: false, error: "الطفل غير موجود" };
  try {
    const code = await issueAccount(child);
    if (child.user_id) await supabaseAdmin().auth.admin.signOut(child.user_id).catch(() => undefined); // best effort
    return { ok: true, name: child.full_name, login: child.login_id, code };
  } catch (e) {
    return { ok: false, error: `تعذّر توليد رمز جديد: ${explain(e)}` };
  }
}

export async function enroll(form: FormData) {
  await runRpc("request_enrollment", { p_child: String(form.get("child")), p_group: String(form.get("group")) },
    "/guardian/groups", "أُرسل طلب التسجيل إلى المسبح");
}
export async function endEnrollment(form: FormData) {
  await runRpc("end_enrollment", { p_enrollment: String(form.get("id")) }, "/guardian/groups", "حُدّث التسجيل");
}
