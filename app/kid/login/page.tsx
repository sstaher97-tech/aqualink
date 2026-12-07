import { kidLogin } from "./actions";

type Search = Promise<{ err?: string }>;
export default async function KidLogin({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  return (
    <div style={{ paddingTop: 40 }}>
      <div style={{ textAlign: "center" }}>
        <svg width="72" height="72" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#2fd1c8" /><path d="M6 22c4-4 7-4 10 0s7 4 10 0 6-4 8-1v9a14 14 0 0 1-28 0z" fill="#0a2540" /></svg>
        <h1>أهلاً بك يا بطل</h1>
        <p className="meta">ادخل بالمعرّف والرمز اللذين أعطاك إياهما وليّك.</p>
      </div>
      {sp.err && <div className="flash bad" role="alert">{sp.err}</div>}
      <form action={kidLogin} className="list" style={{ marginTop: 12 }}>
        <div><label htmlFor="id">معرّف الدخول</label><input id="id" name="login" dir="ltr" required autoComplete="username" autoCapitalize="none" /></div>
        <div><label htmlFor="code">الرمز</label><input id="code" name="code" dir="ltr" required autoComplete="current-password" placeholder="XXXX-XXXX" autoCapitalize="characters" /></div>
        <button className="btn p" type="submit">دخول</button>
      </form>
    </div>
  );
}
