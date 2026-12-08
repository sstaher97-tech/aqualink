import Link from "next/link";
import { currentUser } from "@/lib/session";
import { m } from "@/lib/i18n";
import { fmtTime } from "@/lib/kidcode";
import { AddChildForm, ResetCodeButton } from "@/components/ChildForms";
import { AppDownload } from "@/components/AppDownload";

export const dynamic = "force-dynamic";

export default async function Guardian() {
  const { supabase, user } = await currentUser();
  const { data: links } = await supabase.from("guardian_links").select("child_id").eq("guardian_id", user!.id);
  const ids = (links ?? []).map((l) => l.child_id);
  const [{ data: kids }, { data: enr }, { data: results }] = await Promise.all([
    supabase.from("child_profiles").select("id, full_name, birth_year, member_no, login_id, user_id").in("id", ids),
    supabase.from("group_enrollments").select("child_id, status, group:swim_groups(name)").in("child_id", ids).in("status", ["requested", "active"]),
    supabase.from("swim_results").select("child_id, event, time_ms, recorded_on").in("child_id", ids).order("recorded_on", { ascending: false }),
  ]);
  const year = new Date().getFullYear();
  const years = Array.from({ length: 15 }, (_, i) => year - 3 - i);
  type E = { child_id: string; status: keyof typeof m.enrollment; group: { name: string } };
  return (
    <>
      <h1>أطفالي</h1>
      <p className="meta">سجّل طفلك، ثم أعطه معرّف الدخول ورمزه ليفتح تطبيق السبّاح على هاتفه: <span dir="ltr">/kid</span></p>
      <div style={{ marginTop: 16 }}><AppDownload variant="panel" /></div>
      <div className="two" style={{ marginTop: 16 }}>
        <div className="list" style={{ alignContent: "start" }}>
          {(kids ?? []).length === 0 && <div className="empty">لم تسجّل أي طفل بعد.</div>}
          {(kids ?? []).map((k) => {
            const e = ((enr ?? []) as unknown as E[]).find((x) => x.child_id === k.id);
            const last = (results ?? []).find((r) => r.child_id === k.id);
            return (
              <div className="card" key={k.id}>
                <div className="row"><h3 style={{ margin: 0 }}>{k.full_name}</h3><span className="meta">{year - k.birth_year} سنوات</span>
                  <span className={`chip sp ${e?.status === "active" ? "ok" : e ? "wait" : ""}`}>{e ? m.enrollment[e.status] : "غير مسجّل في فوج"}</span></div>
                {e && <div className="meta">{e.group.name}</div>}
                {last && <div className="meta">آخر نتيجة: {last.event} في {fmtTime(last.time_ms)}</div>}
                <label style={{ marginTop: 10 }}>معرّف الدخول</label><div className="cred">{k.login_id}</div>
                {!k.user_id && <div className="flash wait">حساب التطبيق لم يُنشأ بعد. اضغط «رمز دخول جديد».</div>}
                <div className="row"><ResetCodeButton childId={k.id} /><Link className="btn" href={`/guardian/card/${k.id}`}>البطاقة</Link><Link className="btn" href={`/guardian/groups?child=${k.id}`}>الأفواج</Link></div>
              </div>
            );
          })}
        </div>
        <AddChildForm years={years} defaultYear={year - 8} />
      </div>
    </>
  );
}
