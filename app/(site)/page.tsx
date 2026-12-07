import { currentUser } from "@/lib/session";
import { m, dzd, when } from "@/lib/i18n";
import { Flash } from "@/components/Flash";
import { requestBooking } from "./actions";

export const dynamic = "force-dynamic";

type Search = Promise<{ wilaya?: string; level?: string; ok?: string; err?: string; denied?: string }>;

export default async function Directory({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const { supabase } = await currentUser();
  let q = supabase.from("class_sessions")
    .select("id, starts_at, ends_at, level, capacity, price_dzd, facility:facilities(name, wilaya, kind, verified), coach_id")
    .eq("cancelled", false).gt("starts_at", new Date().toISOString()).order("starts_at").limit(50);
  if (sp.level) q = q.eq("level", sp.level);
  const [{ data: sessions, error }, { data: seats }, { data: coaches }] = await Promise.all([
    q, supabase.from("session_availability").select("*"), supabase.from("coach_directory").select("coach_id, full_name, verified"),
  ]);
  const seat = new Map((seats ?? []).map((s) => [s.session_id, s.confirmed as number]));
  const coachName = new Map((coaches ?? []).map((c) => [c.coach_id, c.full_name as string]));
  type Facility = { name: string; wilaya: string; kind: "public" | "private"; verified: boolean };
  const list = (sessions ?? []).filter((s) => {
    const f = s.facility as unknown as Facility | null;
    return !sp.wilaya || f?.wilaya === sp.wilaya;
  });

  return (
    <>
      <h1>ابحث عن حصة سباحة</h1>
      <p className="meta">الحصص القادمة في المسابح المسجّلة. الشارة &quot;موثّق&quot; تعني أن الإدارة راجعت وثائق المنشأة.</p>
      <Flash ok={sp.ok} err={sp.denied ? m.errors.forbidden : sp.err} />
      <form className="row" style={{ margin: "14px 0 18px" }}>
        <div><label htmlFor="wilaya">الولاية</label><input id="wilaya" name="wilaya" defaultValue={sp.wilaya ?? ""} placeholder="مثال: تيسمسيلت" /></div>
        <div><label htmlFor="level">المستوى</label>
          <select id="level" name="level" defaultValue={sp.level ?? ""}>
            <option value="">الكل</option>
            {Object.entries(m.level).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select></div>
        <button className="btn" type="submit" style={{ alignSelf: "end" }}>تصفية</button>
      </form>
      {error && <Flash err={m.errors.unknown} />}
      <div className="list">
        {list.length === 0 && <div className="empty">لا توجد حصص قادمة بهذه الفلاتر.</div>}
        {list.map((s) => {
          const f = s.facility as unknown as Facility;
          const taken = seat.get(s.id) ?? 0;
          const full = taken >= s.capacity;
          return (
            <div className="card row" key={s.id}>
              <div>
                <b>{when(s.starts_at)}</b> · {m.level[s.level as keyof typeof m.level]}
                <div className="meta">{f.name} ({f.wilaya}، {m.kind[f.kind]}) {f.verified ? "· موثّق" : "· غير موثّق"} · {coachName.get(s.coach_id) ?? ""}</div>
                <div className="meta">{dzd(s.price_dzd)} · {taken}/{s.capacity} مؤكد · منقذ حاضر</div>
              </div>
              <form action={requestBooking} className="sp">
                <input type="hidden" name="session" value={s.id} />
                <button className="btn p" type="submit" disabled={full}>{full ? "ممتلئة" : "طلب حجز"}</button>
              </form>
            </div>
          );
        })}
      </div>
    </>
  );
}
