import { currentUser } from "@/lib/session";
import { m } from "@/lib/i18n";
import { Flash } from "@/components/Flash";
import { step, inspect } from "./actions";

export const dynamic = "force-dynamic";
type Search = Promise<{ ok?: string; err?: string }>;

const NEXT: Record<string, [string, string] | undefined> = {
  requested: ["confirm_rental", "تأكيد وحجز قطعة"],
  confirmed: ["hand_over_rental", "تسجيل التسليم"],
  handed_over: ["record_return", "تسجيل الإرجاع"],
};

export default async function PoolRentals({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const { supabase } = await currentUser();
  // RLS limits rows to facilities this operator staffs.
  const { data } = await supabase.from("equipment_rentals")
    .select("id, status, unit:equipment_units(code), type:equipment_types(name)")
    .in("status", ["requested", "confirmed", "handed_over", "returned"]).order("created_at");
  type Row = { id: string; status: keyof typeof m.rental; unit: { code: string } | null; type: { name: string } };
  const rows = (data ?? []) as unknown as Row[];
  return (
    <>
      <h1>طلبات الكراء</h1>
      <p className="meta">الإرجاع يضع القطعة في الفحص؛ لا تعود متاحة إلا بعد نتيجة &quot;سليمة&quot;.</p>
      <Flash ok={sp.ok} err={sp.err} />
      <div className="list">
        {rows.length === 0 && <div className="empty">لا طلبات مفتوحة.</div>}
        {rows.map((r) => (
          <div className="card" key={r.id}>
            <div className="row"><b>{r.type.name}</b>{r.unit && <span className="meta">القطعة {r.unit.code}</span>}<span className="chip sp">{m.rental[r.status]}</span></div>
            {NEXT[r.status] && (
              <form action={step} className="row" style={{ marginTop: 10 }}>
                <input type="hidden" name="id" value={r.id} /><input type="hidden" name="fn" value={NEXT[r.status]![0]} />
                <button className="btn p" type="submit">{NEXT[r.status]![1]}</button>
              </form>
            )}
            {r.status === "returned" && (
              <form action={inspect} style={{ marginTop: 10, display: "grid", gap: 8 }}>
                <input type="hidden" name="id" value={r.id} />
                <div><label htmlFor={`res-${r.id}`}>نتيجة الفحص</label>
                  <select id={`res-${r.id}`} name="result"><option value="ok">سليمة</option><option value="damaged">تالفة</option><option value="missing">مفقودة</option></select></div>
                <div><label htmlFor={`note-${r.id}`}>ملاحظة (إلزامية عند التلف أو الفقدان)</label><textarea id={`note-${r.id}`} name="note" maxLength={200} /></div>
                <button className="btn p" type="submit">حفظ الفحص وإغلاق الطلب</button>
              </form>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
