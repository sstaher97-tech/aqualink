import { currentUser } from "@/lib/session";
import { m, when } from "@/lib/i18n";
import { Flash } from "@/components/Flash";
import { cancelBooking } from "./actions";

export const dynamic = "force-dynamic";
type Search = Promise<{ ok?: string; err?: string }>;

export default async function MyBookings({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const { supabase, user } = await currentUser();
  // RLS returns only this learner's rows; the filter keeps the intent explicit.
  const { data } = await supabase.from("bookings")
    .select("id, status, late_cancel, session:class_sessions(starts_at, level, facility:facilities(name))")
    .eq("learner_id", user!.id).order("created_at", { ascending: false });
  type Row = { id: string; status: keyof typeof m.booking; session: { starts_at: string; level: keyof typeof m.level; facility: { name: string } } };
  const rows = (data ?? []) as unknown as Row[];
  return (
    <>
      <h1>حجوزاتي</h1>
      <p className="meta">الإلغاء مجاني قبل 24 ساعة من الحصة؛ بعدها يُسجَّل كإلغاء متأخر ويُبلَّغ المدرب.</p>
      <Flash ok={sp.ok} err={sp.err} />
      <div className="list">
        {rows.length === 0 && <div className="empty">لا حجوزات بعد. ابدأ من الدليل.</div>}
        {rows.map((b) => (
          <div className="card row" key={b.id}>
            <div><b>{when(b.session.starts_at)}</b> · {m.level[b.session.level]}<div className="meta">{b.session.facility.name}</div></div>
            <span className={`chip sp ${b.status === "confirmed" ? "ok" : b.status === "requested" ? "wait" : ""}`}>{m.booking[b.status]}</span>
            {(b.status === "requested" || b.status === "confirmed") && new Date(b.session.starts_at) > new Date() && (
              <form action={cancelBooking}><input type="hidden" name="id" value={b.id} /><button className="btn d" type="submit">إلغاء</button></form>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
