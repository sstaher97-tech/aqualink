import Link from "next/link";
import { currentUser } from "@/lib/session";
import { m } from "@/lib/i18n";
import { supabaseConfigured } from "@/lib/env";
import { SetupNotice } from "@/components/SetupNotice";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  if (!supabaseConfigured()) return <main><SetupNotice /></main>;
  const { user, role } = await currentUser();
  return (
    <>
      <header className="top">
        <nav aria-label="القائمة الرئيسية">
          <Link href="/" className="brand"><img src="/logo-128.png" alt="" width={40} height={40} />{m.brand}</Link>
          <Link href="/">{m.nav.directory}</Link>
          {role === "learner" && <><Link href="/guardian">أطفالي</Link><Link href="/learner/bookings">{m.nav.bookings}</Link><Link href="/learner/rentals">{m.nav.rentals}</Link></>}
          {role === "coach" && <><Link href="/coach/requests">{m.nav.coach}</Link><Link href="/coach/groups">أفواجي</Link></>}
          {role === "pool_operator" && <><Link href="/pool/groups">تسجيلات الأفواج</Link><Link href="/pool/rentals">{m.nav.pool}</Link></>}
          {role === "admin" && <Link href="/admin">{m.nav.admin}</Link>}
          {role === "child" && <Link href="/kid">تطبيقي</Link>}
          {user
            ? <form action="/auth/signout" method="post"><button className="btn" type="submit">{m.nav.logout}</button></form>
            : <Link href="/login">{m.nav.login}</Link>}
        </nav>
      </header>
      <main>{children}</main>
    </>
  );
}
