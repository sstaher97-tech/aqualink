import { currentUser } from "@/lib/session";
import { Flash } from "@/components/Flash";
import { verify, createFacility } from "./actions";
import { getWilayas, wilayaLabel } from "@/lib/wilayas";

export const dynamic = "force-dynamic";
type Search = Promise<{ ok?: string; err?: string }>;

export default async function Admin({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const { supabase } = await currentUser();
  const [{ data: facilities }, { data: coaches }, { data: audit }] = await Promise.all([
    supabase.from("facilities").select("id, name, wilaya").eq("verified", false),
    supabase.from("coach_directory").select("coach_id, full_name, certification").eq("verified", false),
    supabase.from("audit_logs").select("id, action, entity, at").order("at", { ascending: false }).limit(30),
  ]);
  const wilayas = await getWilayas();
  return (
    <>
      <h1>الإدارة</h1>
      <Flash ok={sp.ok} err={sp.err} />
      <form action={createFacility} className="card" style={{ display: "grid", gap: 12, marginTop: 16 }}>
        <h2>إضافة مسبح</h2>
        <div className="fields">
          <div><label htmlFor="n-n">اسم المسبح</label><input id="n-n" name="name" required maxLength={120} /></div>
          <div><label htmlFor="n-w">الولاية</label><select id="n-w" name="wilaya" required defaultValue="">
            <option value="" disabled>اختر</option>{wilayas.map((w) => <option key={w.code} value={w.code}>{wilayaLabel(w)}</option>)}</select></div>
          <div><label htmlFor="n-k">النوع</label><select id="n-k" name="kind"><option value="public">عمومي</option><option value="private">خاص</option></select></div>
          <div><label htmlFor="n-e">بريد المسيّر (اختياري)</label><input id="n-e" name="operator" type="email" dir="ltr" placeholder="operator@example.dz" /></div>
        </div>
        <label className="opt"><input type="checkbox" name="verified" defaultChecked /> راجعتُ وثائق المنشأة: تظهر بشارة «موثّق»</label>
        <button className="btn p" type="submit" style={{ justifySelf: "start" }}>إضافة المسبح</button>
      </form>
      <h2>بانتظار التحقق</h2>
      <div className="list">
        {[...(facilities ?? []).map((f) => ({ kind: "facility", id: f.id, name: f.name, d: f.wilaya })),
          ...(coaches ?? []).map((c) => ({ kind: "coach", id: c.coach_id, name: c.full_name, d: c.certification ?? "" }))].map((x) => (
          <form action={verify} className="card row" key={x.id}>
            <b>{x.name}</b><span className="meta">{x.d}</span>
            <input type="hidden" name="kind" value={x.kind} /><input type="hidden" name="id" value={x.id} />
            <button className="btn p sp" type="submit">توثيق</button>
          </form>
        ))}
        {(facilities ?? []).length + (coaches ?? []).length === 0 && <div className="empty">لا طلبات معلّقة.</div>}
      </div>
      <h2>سجل العمليات</h2>
      <div className="list">{(audit ?? []).map((a) => <div className="card meta" key={a.id}>{new Date(a.at).toLocaleString("ar-DZ")} · {a.action} · {a.entity}</div>)}</div>
    </>
  );
}
