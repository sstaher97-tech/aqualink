import { currentUser } from "@/lib/session";
import { Flash } from "@/components/Flash";
import { fmtTime } from "@/lib/kidcode";
import { recordResult } from "./actions";

export const dynamic = "force-dynamic";
const EVENTS = ["25م حرة", "25م ظهر", "25م صدر", "50م حرة"];
type Search = Promise<{ ok?: string; err?: string }>;

export default async function CoachGroups({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const { supabase, user } = await currentUser();
  const { data: groups } = await supabase.from("swim_groups").select("id, name, capacity").eq("coach_id", user!.id).eq("active", true);
  const gids = (groups ?? []).map((g) => g.id);
  // RLS: the coach sees only children enrolled (active) in his own groups
  const { data: enr } = await supabase.from("group_enrollments").select("group_id, child:child_profiles(id, full_name, birth_year)").in("group_id", gids).eq("status", "active");
  const { data: recent } = await supabase.from("swim_results").select("id, event, time_ms, child:child_profiles(full_name)").eq("coach_id", user!.id).order("created_at", { ascending: false }).limit(8);
  type E = { group_id: string; child: { id: string; full_name: string; birth_year: number } };
  const members = (enr ?? []) as unknown as E[];
  type R = { id: string; event: string; time_ms: number; child: { full_name: string } };
  return (
    <>
      <h1>أفواجي والنتائج</h1>
      <p className="meta">النتيجة تظهر فوراً في تطبيق الطفل وعند وليّه، ولا تظهر لغيرهما.</p>
      <Flash ok={sp.ok} err={sp.err} />
      <div className="two">
        <div className="list" style={{ alignContent: "start" }}>
          {(groups ?? []).map((g) => {
            const ms = members.filter((e) => e.group_id === g.id);
            return <div className="card" key={g.id}><div className="row"><b>{g.name}</b><span className="meta sp">{ms.length}/{g.capacity}</span></div>
              <ul className="meta">{ms.map((e) => <li key={e.child.id}>{e.child.full_name}</li>)}</ul></div>;
          })}
          {(groups ?? []).length === 0 && <div className="empty">لا أفواج مسندة إليك بعد.</div>}
          {((recent ?? []) as unknown as R[]).map((r) => <div className="row card" key={r.id}><span>{r.child.full_name} · {r.event}</span><b className="sp">{fmtTime(r.time_ms)}</b></div>)}
        </div>
        <form action={recordResult} className="card" style={{ display: "grid", gap: 12, alignSelf: "start" }}>
          <h3 style={{ margin: 0 }}>تسجيل نتيجة</h3>
          <div><label htmlFor="r-k">السبّاح</label><select id="r-k" name="child" required>{members.map((e) => <option key={e.child.id} value={e.child.id}>{e.child.full_name}</option>)}</select></div>
          <div><label htmlFor="r-e">السباق</label><select id="r-e" name="event">{EVENTS.map((v) => <option key={v}>{v}</option>)}</select></div>
          <div><label htmlFor="r-t">الزمن (ثوانٍ أو د:ث)</label><input id="r-t" name="time" dir="ltr" required placeholder="31.45" inputMode="decimal" /></div>
          <div><label htmlFor="r-c">النوع</label><select id="r-c" name="context"><option value="training">تدريب</option><option value="competition">منافسة</option></select></div>
          <button className="btn p" type="submit" disabled={members.length === 0}>حفظ النتيجة</button>
        </form>
      </div>
    </>
  );
}
