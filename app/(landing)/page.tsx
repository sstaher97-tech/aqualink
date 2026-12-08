import Link from "next/link";
import { currentUser } from "@/lib/session";
import { HeroPool } from "@/components/HeroPool";
import { SearchBlock } from "@/components/SearchBlock";
import { PoolCard, type PoolRow } from "@/components/PoolCard";
import { AppDownload } from "@/components/AppDownload";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await currentUser();
  const { data } = await supabase.from("pool_directory")
    .select("id, name, wilaya, wilaya_code, kind, lanes, verified, opening_hours, cover_path, upcoming_sessions, groups, demo, min_price, next_session_at")
    .order("verified", { ascending: false }).order("upcoming_sessions", { ascending: false }).limit(60);
  const pools = (data ?? []) as (PoolRow & { wilaya_code: number | null })[];
  const byWilaya = new Map<number, { name: string; n: number }>();
  for (const p of pools) if (p.wilaya_code) {
    const e = byWilaya.get(p.wilaya_code) ?? { name: p.wilaya, n: 0 };
    e.n++; byWilaya.set(p.wilaya_code, e);
  }

  return (
    <>
      <section className="hero">
        <HeroPool />
        <div className="hero-in">
          {sp.denied && <div className="flash bad" role="alert" style={{ maxWidth: 560 }}>هذه الصفحة غير متاحة لحسابك.</div>}
          <h1>تعلّم السباحة في مسبح قريب منك</h1>
          <p className="lead">مسابح ومدربون في كل ولايات الجزائر. احجز حصة، سجّل طفلك في فوج، وتابع تقدّمه من مكان واحد.</p>
          <SearchBlock />
        </div>
      </section>

      {byWilaya.size > 0 && (
        <section className="section" aria-labelledby="w-h">
          <div className="section-head"><h2 id="w-h">ولايات فيها مسابح مسجّلة</h2></div>
          <nav className="wilaya-strip" aria-label="الولايات">
            {[...byWilaya.entries()].sort((a, b) => b[1].n - a[1].n).map(([code, w]) => (
              <Link key={code} href={`/pools?wilaya=${code}`}>{w.name}<b>{w.n}</b></Link>
            ))}
          </nav>
        </section>
      )}

      <section className="section" aria-labelledby="p-h">
        <div className="section-head">
          <h2 id="p-h">مسابح على المنصة</h2>
          <Link href="/pools" className="sp">كل المسابح</Link>
        </div>
        {pools.length
          ? <>{pools.some((p) => p.demo) && <p className="meta" style={{ marginBottom: 14 }}>المسابح المعلَّمة «تجريبي» بيانات للعرض والتجربة، وستُحذف عند إطلاق المنصة.</p>}
              <div className="pools">{pools.slice(0, 6).map((p) => <PoolCard key={p.id} p={p} />)}</div></>
          : <div className="empty">لم تُسجَّل مسابح بعد. المسابح تُضاف من لوحة الإدارة.</div>}
      </section>

      <section className="band" aria-labelledby="g-h">
        <div className="band-in">
          <div>
            <h2 id="g-h">لطفلك تطبيقه الخاص</h2>
            <p className="meta" style={{ fontSize: 16, marginTop: 8, maxWidth: "52ch" }}>
              يرى الطفل بطاقته وبرنامجه وفوجه ونتائجه فقط. لا رسائل، ولا حجز، ولا مشاركة موقع. وأنت تتحكم في حسابه.
            </p>
            <ol className="steps">
              <li><div><b>سجّل طفلك</b><p className="meta">من حسابك، باسمه وسنة ميلاده وموافقتك.</p></div></li>
              <li><div><b>اختر فوجاً يناسب سنّه</b><p className="meta">يقبل المسبح الطلب إن بقيت أماكن.</p></div></li>
              <li><div><b>أعطه معرّف الدخول ورمزه</b><p className="meta">يفتح التطبيق من هاتفه ويرى حصصه ونتائجه.</p></div></li>
            </ol>
            <div className="row" style={{ marginTop: 22 }}>
              <Link className="btn p" href="/guardian">سجّل طفلك</Link>
              <AppDownload />
              <Link className="btn" href="/kid/login">دخول السبّاح من المتصفح</Link>
            </div>
          </div>
          <div className="member" aria-hidden="true">
            <div className="row"><img src="/logo-128.png" alt="" width={40} height={40} /><b>AquaLink</b><span className="sp lt">بطاقة سبّاح</span></div>
            <div style={{ fontSize: 24, fontWeight: 600, marginTop: 22 }}>سامي بن علي</div>
            <div className="lt">الدلافين الصغار، مبتدئ</div>
            <div className="row" style={{ marginTop: 18 }}>
              <span dir="ltr" style={{ fontFamily: "ui-monospace,monospace", letterSpacing: ".12em" }}>AQX417500</span>
              <span className="sp lt">مثال</span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
