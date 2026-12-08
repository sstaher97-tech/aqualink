import Link from "next/link";
import { currentUser } from "@/lib/session";
import { m } from "@/lib/i18n";

type L = [string, string];
export async function SiteHeader() {
  const { user, role } = await currentUser();
  const links: L[] = [["/pools", "المسابح"]];
  if (role === "learner") links.push(["/guardian", "أطفالي"], ["/learner/bookings", m.nav.bookings], ["/learner/rentals", m.nav.rentals]);
  if (role === "coach") links.push(["/coach/requests", m.nav.coach], ["/coach/groups", "أفواجي"]);
  if (role === "pool_operator") links.push(["/pool/facility", "منشأتي"], ["/pool/groups", "تسجيلات الأفواج"], ["/pool/rentals", m.nav.pool]);
  if (role === "admin") links.push(["/admin", m.nav.admin]);
  if (role === "child") links.push(["/kid", "تطبيقي"]);
  const account = user
    ? <form action="/auth/signout" method="post"><button className="btn" type="submit">{m.nav.logout}</button></form>
    : <Link className="btn p" href="/login">{m.nav.login}</Link>;
  return (
    <header className="top">
      <nav aria-label="القائمة الرئيسية">
        <Link href="/" className="brand"><img src="/logo-128.png" alt="" width={40} height={40} />{m.brand}</Link>
        <div className="links">{links.map(([h, t]) => <Link key={h} href={h}>{t}</Link>)}{account}</div>
        <details className="menu">
          <summary aria-label="القائمة">القائمة</summary>
          <div className="sheet">{links.map(([h, t]) => <Link key={h} href={h}>{t}</Link>)}{account}</div>
        </details>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="foot">
      <div className="foot-in">
        <span>© {new Date().getFullYear()} AquaLink</span>
        <Link href="/pools">دليل المسابح</Link>
        <Link href="/login">الدخول</Link>
        <a href="https://github.com/sstaher97-tech/aqualink/releases/download/android-latest/AquaLink-Swimmer.apk">تطبيق أندرويد</a>
        <span className="sp">منصة السباحة في الجزائر، 69 ولاية</span>
      </div>
    </footer>
  );
}
