import { kidLogin } from "./actions";
import { AppDownload } from "@/components/AppDownload";

type Search = Promise<{ err?: string }>;
export default async function KidLogin({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  return (
    <div style={{ paddingTop: 40 }}>
      <div style={{ textAlign: "center" }}>
        <img src="/logo.png" alt="AquaLink" width={120} height={120} />
        <h1>أهلاً بك يا بطل</h1>
        <p className="meta">ادخل بالمعرّف والرمز اللذين أعطاك إياهما وليّك.</p>
      </div>
      {sp.err && <div className="flash bad" role="alert">{sp.err}</div>}
      <form action={kidLogin} className="list" style={{ marginTop: 12 }}>
        <div><label htmlFor="id">معرّف الدخول</label><input id="id" name="login" dir="ltr" required autoComplete="username" autoCapitalize="none" /></div>
        <div><label htmlFor="code">الرمز</label><input id="code" name="code" dir="ltr" required autoComplete="current-password" placeholder="XXXX-XXXX" autoCapitalize="characters" /></div>
        <button className="btn p" type="submit">دخول</button>
      </form>
      <div style={{ marginTop: 28, display: "grid", justifyItems: "center", gap: 8 }}>
        <AppDownload />
      </div>
    </div>
  );
}
