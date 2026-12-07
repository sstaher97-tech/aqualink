import { currentUser } from "@/lib/session";
import { m } from "@/lib/i18n";
import { Flash } from "@/components/Flash";
import { enroll, endEnrollment } from "../actions";

export const dynamic = "force-dynamic";
const DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
type Search = Promise<{ child?: string; ok?: string; err?: string }>;

export default async function GuardianGroups({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const { supabase, user } = await currentUser();
  const { data: links } = await supabase.from("guardian_links").select("child_id").eq("guardian_id", user!.id);
  const ids = (links ?? []).map((l) => l.child_id);
  const { data: kids } = await supabase.from("child_profiles").select("id, full_name, birth_year").in("id", ids);
  const child = (kids ?? []).find((k) => k.id === sp.child) ?? (kids ?? [])[0];
  if (!child) return <div className="empty">سجّل طفلاً أولاً من صفحة أطفالي.</div>;
  const age = new Date().getFullYear() - child.birth_year;
  const [{ data: groups }, { data: seats }, { data: current }] = await Promise.all([
    supabase.from("swim_groups").select("id, name, level, min_age, max_age, capacity, season, facility:facilities(name), schedule:group_schedule(weekday, start_time, end_time, focus)").eq("active", true),
    supabase.from("group_availability").select("*"),
    supabase.from("group_enrollments").select("id, group_id, status").eq("child_id", child.id).in("status", ["requested", "active"]).maybeSingle(),
  ]);
  const taken = new Map((seats ?? []).map((s) => [s.group_id, s.active as number]));
  type G = { id: string; name: string; level: keyof typeof m.level; min_age: number; max_age: number; capacity: number; season: string; facility: { name: string }; schedule: { weekday: number; start_time: string; end_time: string; focus: string | null }[] };
  return (
    <>
      <h1>الأفواج والتسجيل</h1>
      <form className="row" style={{ margin: "10px 0 16px" }}>
        <div><label htmlFor="child">الطفل</label>
          <select id="child" name="child" defaultValue={child.id}>{(kids ?? []).map((k) => <option key={k.id} value={k.id}>{k.full_name}</option>)}</select></div>
        <button className="btn" type="submit" style={{ alignSelf: "end" }}>عرض</button>
      </form>
      <Flash ok={sp.ok} err={sp.err} />
      {current && (
        <form action={endEnrollment} className="flash wait row">
          <span>{child.full_name}: {m.enrollment[current.status as keyof typeof m.enrollment]}</span>
          <input type="hidden" name="id" value={current.id} />
          <button className="btn d sp" type="submit">{current.status === "requested" ? "سحب الطلب" : "إنهاء التسجيل"}</button>
        </form>
      )}
      <div className="grid">
        {((groups ?? []) as unknown as G[]).map((g) => {
          const a = taken.get(g.id) ?? 0, full = a >= g.capacity, fits = age >= g.min_age && age <= g.max_age;
          return (
            <div className="card" key={g.id}>
              <div className="row"><b>{g.name}</b><span className={`chip sp ${full ? "bad" : "ok"}`}>{full ? "ممتلئ" : `${g.capacity - a} أماكن`}</span></div>
              <div className="meta">{g.facility.name} · {m.level[g.level]} · {g.min_age}–{g.max_age} سنوات · {g.season}</div>
              <ul className="meta">{g.schedule.sort((x, y) => x.weekday - y.weekday).map((s, i) => <li key={i}>{DAYS[s.weekday]} {s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)} {s.focus ? `: ${s.focus}` : ""}</li>)}</ul>
              {!fits ? <span className="meta">خارج الفئة العمرية لطفلك</span> : (
                <form action={enroll}>
                  <input type="hidden" name="child" value={child.id} /><input type="hidden" name="group" value={g.id} />
                  <button className="btn p" type="submit" disabled={full || !!current}>طلب التسجيل</button>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
