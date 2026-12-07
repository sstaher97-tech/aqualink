import { currentUser } from "@/lib/session";
import { m, when } from "@/lib/i18n";
import { Flash } from "@/components/Flash";
import { decide } from "./actions";

export const dynamic = "force-dynamic";
type Search = Promise<{ ok?: string; err?: string }>;

export default async function Requests({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const { supabase, user } = await currentUser();
  const { data } = await supabase.from("bookings")
    .select("id, status, session:class_sessions!inner(starts_at, level, capacity, coach_id, facility:facilities(name))")
    .eq("status", "requested").eq("session.coach_id", user!.id);
  type Row = { id: string; session: { starts_at: string; level: keyof typeof m.level; capacity: number; facility: { name: string } } };
  const rows = (data ?? []) as unknown as Row[];
  return (
    <>
      <h1>طلبات الحجز</h1>
      <p className="meta">يُرفض التأكيد تلقائياً إذا امتلأت الحصة.</p>
      <Flash ok={sp.ok} err={sp.err} />
      <div className="list">
        {rows.length === 0 && <div className="empty">لا طلبات جديدة.</div>}
        {rows.map((b) => (
          <div className="card row" key={b.id}>
            <div><b>{when(b.session.starts_at)}</b> · {m.level[b.session.level]}<div className="meta">{b.session.facility.name} · السعة {b.session.capacity}</div></div>
            <form action={decide} className="sp row">
              <input type="hidden" name="id" value={b.id} />
              <button className="btn p" name="confirm" value="1" type="submit">تأكيد</button>
              <button className="btn d" name="confirm" value="0" type="submit">رفض</button>
            </form>
          </div>
        ))}
      </div>
    </>
  );
}
