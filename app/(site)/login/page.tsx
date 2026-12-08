import Link from "next/link";
import { Flash } from "@/components/Flash";
import { signIn, signUp, forgotPassword } from "./actions";

type Search = Promise<{ mode?: string; next?: string; sent?: string; err?: string; email?: string }>;

export default async function Login({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const mode = sp.mode === "up" ? "up" : sp.mode === "reset" ? "reset" : "in";
  const next = sp.next ?? "/";
  const q = (m: string) => `/login?mode=${m}${sp.next ? `&next=${encodeURIComponent(sp.next)}` : ""}`;
  const sent = sp.sent === "confirm" ? "أنشأنا حسابك. افتح الرسالة التي وصلت إلى بريدك واضغط رابط التأكيد، ثم ادخل هنا."
    : sp.sent === "reset" ? "إن كان البريد مسجّلاً، وصلتك رسالة فيها رابط لتعيين كلمة مرور جديدة." : undefined;

  return (
    <div style={{ maxWidth: 440, margin: "0 auto" }}>
      <h1>{mode === "up" ? "حساب جديد" : mode === "reset" ? "استرجاع كلمة المرور" : "الدخول إلى AquaLink"}</h1>
      {mode !== "reset" && (
        <nav className="row" style={{ margin: "16px 0", gap: 8 }} aria-label="نوع الدخول">
          <Link className={`btn${mode === "in" ? " p" : ""}`} href={q("in")} aria-current={mode === "in" ? "page" : undefined}>لديّ حساب</Link>
          <Link className={`btn${mode === "up" ? " p" : ""}`} href={q("up")} aria-current={mode === "up" ? "page" : undefined}>حساب جديد</Link>
        </nav>
      )}
      <Flash ok={sent} err={sp.err} />

      {mode === "in" && (
        <form action={signIn} className="card" style={{ display: "grid", gap: 14 }}>
          <input type="hidden" name="next" value={next} />
          <div><label htmlFor="e">البريد الإلكتروني</label><input id="e" name="email" type="email" dir="ltr" required autoComplete="email" defaultValue={sp.email ?? ""} /></div>
          <div><label htmlFor="p">كلمة المرور</label><input id="p" name="password" type="password" dir="ltr" required autoComplete="current-password" /></div>
          <button className="btn p" type="submit">دخول</button>
          <Link href="/login?mode=reset" className="meta">نسيت كلمة المرور؟</Link>
        </form>
      )}

      {mode === "up" && (
        <form action={signUp} className="card" style={{ display: "grid", gap: 14 }}>
          <input type="hidden" name="next" value={next} />
          <div><label htmlFor="n">الاسم الكامل</label><input id="n" name="full_name" required maxLength={80} autoComplete="name" /></div>
          <div><label htmlFor="e2">البريد الإلكتروني</label><input id="e2" name="email" type="email" dir="ltr" required autoComplete="email" /></div>
          <div><label htmlFor="p2">كلمة المرور (8 أحرف على الأقل)</label><input id="p2" name="password" type="password" dir="ltr" required minLength={8} autoComplete="new-password" /></div>
          <div><label htmlFor="p3">أعد كتابة كلمة المرور</label><input id="p3" name="password2" type="password" dir="ltr" required minLength={8} autoComplete="new-password" /></div>
          <button className="btn p" type="submit">إنشاء الحساب</button>
          <p className="meta">كل حساب جديد يبدأ كحساب متعلّم أو وليّ. أدوار المدرب والمسبح تمنحها الإدارة بعد التحقق.</p>
        </form>
      )}

      {mode === "reset" && (
        <form action={forgotPassword} className="card" style={{ display: "grid", gap: 14, marginTop: 16 }}>
          <div><label htmlFor="e3">بريدك الإلكتروني</label><input id="e3" name="email" type="email" dir="ltr" required autoComplete="email" /></div>
          <button className="btn p" type="submit">أرسل رابط التعيين</button>
          <Link href="/login" className="meta">العودة إلى الدخول</Link>
        </form>
      )}
    </div>
  );
}
