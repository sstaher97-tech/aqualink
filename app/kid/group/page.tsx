import { loadKid } from "@/lib/kid";
import { m } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function KidGroup() {
  const { supabase, group } = await loadKid();
  if (!group) return <><h1>فوجي</h1><div className="empty">لست مسجّلاً في فوج بعد.</div></>;
  const [{ data: seats }, { data: coach }] = await Promise.all([
    supabase.from("group_availability").select("active").eq("group_id", group.id).maybeSingle(),
    supabase.from("coach_directory").select("full_name, specialty, verified").eq("coach_id", group.coach_id).maybeSingle(),
  ]);
  return (
    <>
      <h1>فوجي</h1>
      <div className="card">
        <h3 style={{ margin: 0 }}>{group.name}</h3>
        <div className="meta">{m.level[group.level]} · {group.min_age}–{group.max_age} سنوات · موسم {group.season}</div>
        {/* only a count: a child never sees other children's names */}
        <div className="kv"><span>عدد السبّاحين</span><b>{seats?.active ?? "—"}</b></div>
        <div className="kv"><span>المسبح</span><span>{group.facility.name}</span></div>
        <div className="kv" style={{ border: 0 }}><span>الحصص</span><span>{group.schedule.length} في الأسبوع</span></div>
      </div>
      {coach && <div className="card" style={{ marginTop: 10 }}><span className="meta">مدربي</span>
        <div className="row"><b>{coach.full_name}</b>{coach.verified && <span className="chip ok">موثّق</span>}</div>
        <div className="meta">{coach.specialty}</div></div>}
    </>
  );
}
