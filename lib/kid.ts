import "server-only";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";

export const DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
type Slot = { weekday: number; start_time: string; end_time: string; focus: string | null };
export type KidGroup = { id: string; name: string; level: "beginner" | "intermediate" | "advanced"; min_age: number; max_age: number; season: string;
  coach_id: string; facility: { name: string }; schedule: Slot[] };

/** Everything the child app shows. RLS limits every query to this child's own rows. */
export async function loadKid() {
  const { supabase, user, role } = await currentUser();
  if (!user || role !== "child") redirect("/kid/login");
  const { data: child } = await supabase.from("child_profiles")
    .select("id, full_name, birth_year, member_no, login_id, medical_certificate, emergency_contact_set").eq("user_id", user.id).single();
  if (!child) redirect("/kid/login");
  const { data: enr } = await supabase.from("group_enrollments")
    .select("group:swim_groups(id, name, level, min_age, max_age, season, coach_id, facility:facilities(name), schedule:group_schedule(weekday, start_time, end_time, focus))")
    .eq("child_id", child.id).eq("status", "active").maybeSingle();
  const group = (enr?.group ?? null) as unknown as KidGroup | null;
  return { supabase, user, child, group };
}

/** Next weekly slot from now, in Algiers time. */
export function nextSlot(group: KidGroup | null) {
  if (!group?.schedule.length) return null;
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Algiers" }));
  const dow = now.getDay(), hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  let best: { dd: number; s: Slot } | null = null;
  for (const s of group.schedule) {
    let dd = (s.weekday - dow + 7) % 7;
    if (dd === 0 && s.start_time.slice(0, 5) <= hm) dd = 7;
    if (!best || dd < best.dd || (dd === best.dd && s.start_time < best.s.start_time)) best = { dd, s };
  }
  return best;
}
export const slotText = (n: ReturnType<typeof nextSlot>) =>
  n ? `${n.dd === 0 ? "اليوم" : n.dd === 1 ? "غداً" : DAYS[n.s.weekday]} ${n.s.start_time.slice(0, 5)}${n.s.focus ? ` · ${n.s.focus}` : ""}` : "لا حصص";
