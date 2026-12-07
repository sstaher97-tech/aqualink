import { loadKid, nextSlot, DAYS } from "@/lib/kid";

export const dynamic = "force-dynamic";

export default async function KidProgram() {
  const { group } = await loadKid();
  if (!group) return <><h1>برنامجي الأسبوعي</h1><div className="empty">سيظهر برنامجك بعد قبولك في فوج.</div></>;
  const n = nextSlot(group);
  const today = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Algiers" })).getDay();
  const order = [...group.schedule].sort((a, b) => ((a.weekday - today + 7) % 7) - ((b.weekday - today + 7) % 7));
  return (
    <>
      <h1>برنامجي الأسبوعي</h1>
      <div className="list">
        {order.map((s, i) => {
          const isNext = n && n.s === s;
          return (
            <div className={`day${isNext ? " next" : ""}`} key={i}>
              <div className="when">{s.start_time.slice(0, 5)}<small>{DAYS[s.weekday]}</small></div>
              <div><b>{s.focus ?? "حصة تدريب"}</b><div className="meta">{s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)} · {group.facility.name}</div>
                {isNext && <span className="chip ok">القادمة</span>}</div>
            </div>
          );
        })}
      </div>
      <div className="card" style={{ marginTop: 12 }}><b>حقيبة السباحة</b><ul><li>نظارات وقبعة</li><li>منشفة وصندل</li><li>قارورة ماء</li></ul></div>
    </>
  );
}
