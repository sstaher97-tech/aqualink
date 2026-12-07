import { currentUser } from "@/lib/session";
import { m, dzd } from "@/lib/i18n";
import { Flash } from "@/components/Flash";
import { requestRental, cancelRental } from "./actions";

export const dynamic = "force-dynamic";
type Search = Promise<{ ok?: string; err?: string }>;

export default async function Rentals({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const { supabase, user } = await currentUser();
  const [{ data: cat }, { data: mine }] = await Promise.all([
    supabase.from("equipment_availability").select("*").order("name"),
    supabase.from("equipment_rentals").select("id, status, inspection, type:equipment_types(name)").eq("learner_id", user!.id).order("created_at", { ascending: false }),
  ]);
  type Mine = { id: string; status: keyof typeof m.rental; type: { name: string } };
  return (
    <>
      <h1>كراء المعدات</h1>
      <p className="meta">الوديعة تُدفع وتُسترد في المسبح. لا تعود القطعة متاحة إلا بعد فحصها.</p>
      <Flash ok={sp.ok} err={sp.err} />
      <div className="list">
        {(cat ?? []).map((t) => (
          <div className="card row" key={t.type_id}>
            <div><b>{t.name}</b> {t.size && <span className="meta">· {t.size}</span>}
              <div className="meta">{dzd(t.price_dzd)} للحصة · وديعة {dzd(t.deposit_dzd)} · {t.available} متاحة</div></div>
            <form action={requestRental} className="sp"><input type="hidden" name="type" value={t.type_id} />
              <button className="btn p" type="submit" disabled={t.available < 1}>طلب كراء</button></form>
          </div>
        ))}
        {(cat ?? []).length === 0 && <div className="empty">لا معدات منشورة بعد.</div>}
      </div>
      <h2>طلباتي</h2>
      <div className="list">
        {((mine ?? []) as unknown as Mine[]).map((r) => (
          <div className="card row" key={r.id}><b>{r.type.name}</b><span className="chip sp">{m.rental[r.status]}</span>
            {r.status === "requested" && <form action={cancelRental}><input type="hidden" name="id" value={r.id} /><button className="btn d" type="submit">إلغاء</button></form>}
          </div>
        ))}
      </div>
    </>
  );
}
