import { Flash } from "@/components/Flash";
import { setPassword } from "./actions";

export default async function NewPassword({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const sp = await searchParams;
  return (
    <div style={{ maxWidth: 440, margin: "0 auto" }}>
      <h1>كلمة مرور جديدة</h1>
      <Flash err={sp.err} />
      <form action={setPassword} className="card" style={{ display: "grid", gap: 14, marginTop: 16 }}>
        <div><label htmlFor="p">كلمة المرور الجديدة</label><input id="p" name="password" type="password" dir="ltr" required minLength={8} autoComplete="new-password" /></div>
        <div><label htmlFor="p2">أعد كتابتها</label><input id="p2" name="password2" type="password" dir="ltr" required minLength={8} autoComplete="new-password" /></div>
        <button className="btn p" type="submit">حفظ</button>
      </form>
    </div>
  );
}
