"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/session";

const back = (q: string) => redirect(`/coach/groups?${q}`);
/** "31.45" or "1:18.90" → milliseconds */
function parseTime(v: string): number {
  const m = v.trim().replace(",", ".").match(/^(?:(\d{1,2}):)?(\d{1,2}(?:\.\d{1,2})?)$/);
  return m ? Math.round((Number(m[1] ?? 0) * 60 + Number(m[2])) * 1000) : NaN;
}

export async function recordResult(form: FormData) {
  const { supabase, user } = await currentUser();
  if (!user) redirect("/login");
  const ms = parseTime(String(form.get("time") ?? ""));
  if (!(ms >= 5000 && ms <= 600000)) back(`err=${encodeURIComponent("اكتب زمناً صحيحاً، مثل 31.45 أو 1:18.90")}`);
  const context = form.get("context") === "competition" ? "competition" : "training";
  // RLS rejects the insert unless the child is in one of this coach's active groups
  const { error } = await supabase.from("swim_results").insert({
    child_id: String(form.get("child")), coach_id: user!.id, event: String(form.get("event")).slice(0, 40), time_ms: ms, context,
  });
  revalidatePath("/coach/groups");
  back(error ? `err=${encodeURIComponent("لا يمكنك تسجيل نتيجة لهذا الطفل")}` : `ok=${encodeURIComponent("حُفظت النتيجة")}`);
}
