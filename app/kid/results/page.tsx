import { loadKid } from "@/lib/kid";
import { fmtTime } from "@/lib/kidcode";

export const dynamic = "force-dynamic";
const LV = ["لم يُقيَّم", "يحتاج عمل", "في تقدّم", "جيد", "متقن"];

export default async function KidResults() {
  const { supabase, user, child } = await loadKid();
  const [{ data: results }, { data: skills }, { data: assess }] = await Promise.all([
    supabase.from("swim_results").select("id, event, time_ms, context, recorded_on").eq("child_id", child.id).order("recorded_on", { ascending: false }),
    supabase.from("skills").select("code, name_ar").order("sort"),
    supabase.from("learner_assessments").select("skill_code, level, assessed_at").eq("learner_id", user!.id).order("assessed_at", { ascending: false }),
  ]);
  const rows = results ?? [];
  const events = [...new Set(rows.map((r) => r.event))];
  const pbs = events.map((ev) => {
    const list = rows.filter((r) => r.event === ev);
    const best = list.reduce((a, b) => (b.time_ms < a.time_ms ? b : a));
    const first = list[list.length - 1];
    return { ev, best, gain: first.time_ms - best.time_ms };
  });
  const level = (code: string) => (assess ?? []).find((a) => a.skill_code === code)?.level ?? 0;
  return (
    <>
      <h1>نتائجي</h1>
      {pbs.length ? (
        <div className="pbs">{pbs.map((p) => (
          <div key={p.ev}><span className="meta">أفضل {p.ev}</span><b>{fmtTime(p.best.time_ms)}</b>
            {p.gain > 0 && <span className="chip ok">تحسّن {(p.gain / 1000).toFixed(2)} ث</span>}</div>
        ))}</div>
      ) : <div className="empty">لا نتائج بعد.</div>}
      <h3>مهاراتي</h3>
      <div className="card">{(skills ?? []).map((s) => {
        const v = level(s.code);
        return (
          <div className="kv" key={s.code}><b>{s.name_ar}</b>
            <span className="row"><span className="lv">{[1, 2, 3, 4].map((i) => <i key={i} className={i <= v ? "f" : ""} />)}</span><span className="meta">{LV[v]}</span></span></div>
        );
      })}</div>
      <h3>كل القياسات</h3>
      {rows.map((r) => (
        <div className="kv" key={r.id}><span>{new Date(r.recorded_on).toLocaleDateString("ar-DZ")} · {r.event} {r.context === "competition" && <span className="chip">منافسة</span>}</span><b>{fmtTime(r.time_ms)}</b></div>
      ))}
    </>
  );
}
