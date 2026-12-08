import { Flash } from "@/components/Flash";
import { sendLink } from "./actions";

type Search = Promise<{ next?: string; sent?: string; err?: string }>;

export default async function Login({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  return (
    <div style={{ maxWidth: 440 }}>
      <h1>الدخول إلى AquaLink</h1>
      <p className="meta">نرسل رابط دخول إلى بريدك، دون كلمة مرور. الدخول برقم الهاتف (SMS) يُفعَّل بعد ربط مزوّد الرسائل.</p>
      <Flash ok={sp.sent ? "أُرسل رابط الدخول. افتح بريدك واضغط عليه." : undefined} err={sp.err} />
      <form action={sendLink} className="card" style={{ display: "grid", gap: 12 }}>
        <input type="hidden" name="next" value={sp.next ?? "/"} />
        <div><label htmlFor="name">الاسم الكامل (للحساب الجديد)</label><input id="name" name="full_name" maxLength={80} autoComplete="name" /></div>
        <div><label htmlFor="email">البريد الإلكتروني</label><input id="email" name="email" type="email" required autoComplete="email" /></div>
        <button className="btn p" type="submit">إرسال رابط الدخول</button>
        <p className="meta" style={{ margin: 0 }}>كل حساب جديد يبدأ بدور &quot;متعلم&quot;. أدوار المدرب والمسبح تمنحها الإدارة بعد التحقق.</p>
      </form>
    </div>
  );
}
