import { currentUser } from "@/lib/session";
import { SearchBlock } from "@/components/SearchBlock";
import { PoolCard, type PoolRow } from "@/components/PoolCard";
import { getWilayas } from "@/lib/wilayas";
import { m } from "@/lib/i18n";

export const dynamic = "force-dynamic";
type Search = Promise<{ q?: string; wilaya?: string; level?: string; kind?: string }>;

export default async function Pools({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const { supabase } = await currentUser();
  const wilayas = await getWilayas();
  const w = wilayas.find((x) => String(x.code) === sp.wilaya);

  let q = supabase.from("pool_directory")
    .select("id, name, wilaya, kind, lanes, verified, opening_hours, cover_path, upcoming_sessions, groups, demo, min_price, next_session_at")
    .order("verified", { ascending: false }).order("name");
  if (w) q = q.eq("wilaya_code", w.code);
  if (sp.q?.trim()) q = q.ilike("name", `%${sp.q.trim().replace(/[%_]/g, "")}%`);
  let { data: pools } = await q;

  // level: keep pools that publish sessions or groups at that level
  const level = sp.level && sp.level in m.level ? sp.level : "";
  if (level && pools?.length) {
    const ids = pools.map((p) => p.id);
    const [{ data: s }, { data: g }] = await Promise.all([
      supabase.from("class_sessions").select("facility_id").in("facility_id", ids).eq("level", level).gt("starts_at", new Date().toISOString()),
      supabase.from("swim_groups").select("facility_id").in("facility_id", ids).eq("level", level).eq("active", true),
    ]);
    const keep = new Set([...(s ?? []), ...(g ?? [])].map((r) => r.facility_id));
    pools = pools.filter((p) => keep.has(p.id));
  }
  const list = (pools ?? []) as PoolRow[];
  const title = w ? `المسابح في ولاية ${w.name_ar}` : "كل المسابح";

  return (
    <>
      <div className="page-head">
        <div><h1>{title}</h1><p>{list.length ? `${list.length} مسبح${list.length > 2 && list.length < 11 ? "ات" : ""} ${level ? `بمستوى ${m.level[level as keyof typeof m.level]}` : ""}` : "ابحث بالاسم أو اختر ولاية."}</p></div>
      </div>
      <SearchBlock q={sp.q} wilaya={sp.wilaya} level={level} className="block" />
      <div style={{ marginTop: 28 }}>
        {list.length
          ? <div className="pools">{list.map((p) => <PoolCard key={p.id} p={p} />)}</div>
          : <div className="empty">{w ? `لا توجد مسابح مسجّلة في ${w.name_ar} بعد.` : "لا نتائج بهذا البحث."} جرّب ولاية مجاورة أو أزل أحد الفلاتر.</div>}
      </div>
    </>
  );
}
