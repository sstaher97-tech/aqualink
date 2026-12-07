import { currentUser } from "@/lib/session";
import { Flash } from "@/components/Flash";
import { verify } from "./actions";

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
  return (
    <>
      <h1>الإدارة</h1>
      <Flash ok={sp.ok} err={sp.err} />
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
