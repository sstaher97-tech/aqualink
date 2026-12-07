"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/session";
import { runRpc } from "@/lib/rpc";

export async function decideEnrollment(form: FormData) {
  const approve = form.get("approve") === "1";
  await runRpc("decide_enrollment", { p_enrollment: String(form.get("id")), p_approve: approve }, "/pool/groups", approve ? "قُبل الطفل وأُبلغ وليّه" : "رُفض الطلب");
}

export async function createGroup(form: FormData) {
  const { supabase } = await currentUser();
  const n = (k: string) => Number(form.get(k));
  // RLS: only staff of this facility can insert; CHECK constraints validate ages, capacity and times
  const { data, error } = await supabase.from("swim_groups").insert({
    facility_id: String(form.get("facility")), coach_id: String(form.get("coach")), name: String(form.get("name")).trim(),
    level: String(form.get("level")), min_age: n("min_age"), max_age: n("max_age"), capacity: n("capacity"), season: String(form.get("season")).trim(),
  }).select("id").single();
  if (!error && data) {
    const { error: e2 } = await supabase.from("group_schedule").insert({
      group_id: data.id, weekday: n("weekday"), start_time: String(form.get("start")), end_time: String(form.get("end")),
      focus: String(form.get("focus") ?? "").trim() || null,
    });
    revalidatePath("/pool/groups");
    if (e2) redirect(`/pool/groups?err=${encodeURIComponent("أُنشئ الفوج لكن وقت الحصة غير صالح")}`);
    redirect(`/pool/groups?ok=${encodeURIComponent("أُنشئ الفوج")}`);
  }
  redirect(`/pool/groups?err=${encodeURIComponent("تحقق من البيانات: الأعمار والسعة والمدرب")}`);
}
