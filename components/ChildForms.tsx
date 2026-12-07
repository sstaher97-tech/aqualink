"use client";
import { useActionState } from "react";
import { registerChild, resetChildCode, type Credentials } from "@/app/(site)/guardian/actions";

function Shown({ s }: { s: Credentials }) {
  if (!s) return null;
  if (!s.ok) return <div className="flash bad" role="alert">{s.error}</div>;
  return (
    <div className="flash ok" role="status">
      <b>بيانات دخول {s.name} لتطبيق السبّاح.</b> احفظها الآن: الرمز لن يظهر مرة أخرى.
      <div className="cred">{s.login}</div>
      <div className="cred" style={{ fontSize: 22, letterSpacing: ".12em" }}>{s.code}</div>
    </div>
  );
}

export function AddChildForm({ years, defaultYear }: { years: number[]; defaultYear: number }) {
  const [state, action, pending] = useActionState(registerChild, null);
  return (
    <form action={action} className="card" style={{ display: "grid", gap: 12 }}>
      <h3 style={{ margin: 0 }}>تسجيل طفل جديد</h3>
      <p className="meta" style={{ margin: 0 }}>نجمع أقل قدر من البيانات، ولا تُنشر بيانات الطفل ولا جدوله للعموم.</p>
      <Shown s={state} />
      <div><label htmlFor="c-name">اسم الطفل الكامل</label><input id="c-name" name="full_name" maxLength={80} required autoComplete="off" /></div>
      <div><label htmlFor="c-year">سنة الميلاد</label>
        <select id="c-year" name="birth_year" defaultValue={defaultYear}>{years.map((y) => <option key={y} value={y}>{y}</option>)}</select></div>
      <label className="opt"><input type="checkbox" name="medical" /> قدّمتُ الشهادة الطبية للمسبح (لا تُرفع الوثيقة هنا)</label>
      <label className="opt"><input type="checkbox" name="consent" required /> أُقرّ أنني الوليّ الشرعي، وأوافق على معالجة بيانات طفلي للتسجيل والمتابعة فقط</label>
      <button className="btn p" type="submit" disabled={pending}>{pending ? "جارٍ التسجيل…" : "تسجيل وتوليد معرّف الدخول"}</button>
    </form>
  );
}

export function ResetCodeButton({ childId }: { childId: string }) {
  const [state, action, pending] = useActionState(resetChildCode, null);
  return (
    <form action={action}>
      <input type="hidden" name="child" value={childId} />
      <Shown s={state} />
      <button className="btn" type="submit" disabled={pending}>{pending ? "…" : "رمز دخول جديد"}</button>
    </form>
  );
}
