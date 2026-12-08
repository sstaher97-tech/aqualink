import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser } from "@/lib/session";
import { m, dzd } from "@/lib/i18n";
import { Flash } from "@/components/Flash";
import { PoolArt } from "@/components/PoolArt";
import { Verified } from "@/components/Verified";
import { photoUrl } from "@/lib/photos";
import { requestBooking } from "./actions";

export const dynamic = "force-dynamic";
const DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const fmtDay = new Intl.DateTimeFormat("ar-DZ", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Algiers" });
const fmtTime = new Intl.DateTimeFormat("ar-DZ", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Africa/Algiers" });

type P = Promise<{ id: string }>;
type S = Promise<{ ok?: string; err?: string }>;

export default async function PoolPage({ params, searchParams }: { params: P; searchParams: S }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase, role } = await currentUser();
  const { data: pool } = await supabase.from("pool_directory").select("*").eq("id", id).maybeSingle();
  if (!pool) notFound();

  const [{ data: photos }, { data: sessions }, { data: seats }, { data: groups }, { data: gseats }, { data: gear }, { data: coaches }] = await Promise.all([
    supabase.from("facility_photos").select("id, path, caption").eq("facility_id", id).order("sort").order("created_at"),
    supabase.from("class_sessions").select("id, starts_at, ends_at, level, capacity, price_dzd, coach_id")
      .eq("facility_id", id).eq("cancelled", false).gt("starts_at", new Date().toISOString()).order("starts_at").limit(20),
    supabase.from("session_availability").select("session_id, confirmed"),
    supabase.from("swim_groups").select("id, name, level, min_age, max_age, capacity, season, schedule:group_schedule(weekday, start_time, end_time)").eq("facility_id", id).eq("active", true),
    supabase.from("group_availability").select("group_id, active"),
    supabase.from("equipment_availability").select("type_id, name, size, price_dzd, deposit_dzd, available").eq("facility_id", id),
    supabase.from("coach_directory").select("coach_id, full_name, specialty, verified"),
  ]);
  const taken = new Map((seats ?? []).map((s) => [s.session_id, s.confirmed as number]));
  const gTaken = new Map((gseats ?? []).map((s) => [s.group_id, s.active as number]));
  const coachOf = new Map((coaches ?? []).map((c) => [c.coach_id, c]));
  const pics = (photos ?? []).slice(0, 5);
  type G = { id: string; name: string; level: keyof typeof m.level; min_age: number; max_age: number; capacity: number; season: string; schedule: { weekday: number; start_time: string; end_time: string }[] };

  return (
    <>
      <Flash ok={sp.ok} err={sp.err} />
      <div className={`gallery${pics.length <= 1 ? " one" : ""}`}>
        {pics.length
          ? pics.map((p, i) => <figure key={p.id} style={{ margin: 0 }}><img src={photoUrl(p.path)} alt={p.caption ?? pool.name} loading={i ? "lazy" : "eager"} /></figure>)
          : <div><PoolArt seed={pool.id} lanes={pool.lanes} title={pool.name} /></div>}
      </div>

      <div className="pool-layout">
        <div>
          <div className="row" style={{ alignItems: "start" }}>
            <div>
              <h1>{pool.name}</h1>
              <p className="meta" style={{ fontSize: 16, marginTop: 6 }}>{pool.address ? `${pool.address}، ` : ""}{pool.wilaya}{" "}
                <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${pool.name} ${pool.wilaya} الجزائر`)}`} target="_blank" rel="noopener">على الخريطة</a></p>
              {pool.demo && <p className="chip" style={{ marginTop: 8 }}>بيانات تجريبية للعرض</p>}
            </div>
            {pool.verified && <span className="sp"><Verified label="منشأة موثّقة" /></span>}
          </div>
          {pool.notice && <div className="flash wait" style={{ marginTop: 16 }}>{pool.notice}</div>}
          {pool.description && <p style={{ marginTop: 16, maxWidth: "68ch" }}>{pool.description}</p>}

          <h2 style={{ marginTop: 36, marginBottom: 14 }}>الحصص القادمة</h2>
          <div className="list">
            {(sessions ?? []).length === 0 && <div className="empty">لا حصص منشورة حالياً في هذا المسبح.</div>}
            {(sessions ?? []).map((s) => {
              const t = taken.get(s.id) ?? 0, full = t >= s.capacity, c = coachOf.get(s.coach_id);
              const start = new Date(s.starts_at);
              return (
                <div className="slot" key={s.id}>
                  <div className="t">{fmtTime.format(start)}<small>{fmtDay.format(start)}</small></div>
                  <div>
                    <b>{m.level[s.level as keyof typeof m.level]}</b> <span className="meta">مع {c?.full_name ?? "المدرب"}</span>
                    <div className="meta">{dzd(s.price_dzd)} للحصة، منقذ حاضر، {t} من {s.capacity} أماكن محجوزة</div>
                    <div className={`seats${full ? " full" : ""}`}><b style={{ width: `${Math.min(100, (t / s.capacity) * 100)}%` }} /></div>
                  </div>
                  {role === "learner" || !role
                    ? <form action={requestBooking}><input type="hidden" name="session" value={s.id} /><input type="hidden" name="pool" value={id} />
                        <button className="btn p" type="submit" disabled={full}>{full ? "ممتلئة" : "احجز"}</button></form>
                    : <span />}
                </div>
              );
            })}
          </div>

          {(groups ?? []).length > 0 && <>
            <h2 style={{ marginTop: 36, marginBottom: 14 }}>أفواج الأطفال</h2>
            <div className="grid">
              {((groups ?? []) as unknown as G[]).map((g) => {
                const a = gTaken.get(g.id) ?? 0;
                return (
                  <div className="card" key={g.id}>
                    <div className="row"><h3>{g.name}</h3><span className={`chip sp ${a >= g.capacity ? "bad" : "ok"}`}>{a >= g.capacity ? "ممتلئ" : `${g.capacity - a} أماكن`}</span></div>
                    <p className="meta">{m.level[g.level]}، من {g.min_age} إلى {g.max_age} سنوات، موسم {g.season}</p>
                    <p className="meta">{g.schedule.sort((x, y) => x.weekday - y.weekday).map((s) => `${DAYS[s.weekday]} ${s.start_time.slice(0, 5)}`).join("، ")}</p>
                  </div>
                );
              })}
            </div>
            <p style={{ marginTop: 12 }}><Link href="/guardian">سجّل طفلك في فوج من صفحة أطفالي</Link></p>
          </>}

          {(gear ?? []).length > 0 && <>
            <h2 style={{ marginTop: 36, marginBottom: 14 }}>معدات للكراء</h2>
            <div className="grid">
              {(gear ?? []).map((t) => (
                <div className="card" key={t.type_id}>
                  <div className="row"><h3>{t.name}</h3><span className={`chip sp ${t.available ? "ok" : "bad"}`}>{t.available ? `${t.available} متاحة` : "غير متاحة"}</span></div>
                  <p className="meta">{t.size ? `${t.size}، ` : ""}{dzd(t.price_dzd)} للحصة، وديعة {dzd(t.deposit_dzd)}</p>
                </div>
              ))}
            </div>
            <p style={{ marginTop: 12 }}><Link href="/learner/rentals">اطلب الكراء من صفحة الكراء</Link></p>
          </>}
        </div>

        <aside className="card">
          <h3 style={{ marginBottom: 6 }}>معلومات المسبح</h3>
          <div className="kv"><span>النوع</span><span>{pool.kind === "public" ? "عمومي" : "خاص"}</span></div>
          <div className="kv"><span>الولاية</span><span>{pool.wilaya}</span></div>
          {pool.opening_hours && <div className="kv"><span>أوقات الفتح</span><span dir="ltr">{pool.opening_hours}</span></div>}
          {pool.lanes && <div className="kv"><span>الأروقة</span><span>{pool.lanes}</span></div>}
          <div className="kv"><span>الحصص القادمة</span><span>{pool.upcoming_sessions}</span></div>
          <div className="kv"><span>أفواج الأطفال</span><span>{pool.groups}</span></div>
          {!role && <Link className="btn p" style={{ width: "100%", marginTop: 14 }} href={`/login?next=/pools/${id}`}>ادخل لتحجز</Link>}
        </aside>
      </div>
    </>
  );
}
