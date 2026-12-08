import Link from "next/link";
import { PoolArt } from "@/components/PoolArt";
import { Verified } from "@/components/Verified";
import { photoUrl } from "@/lib/photos";

export type PoolRow = {
  id: string; name: string; wilaya: string; kind: "public" | "private"; lanes: number | null; verified: boolean;
  opening_hours: string | null; cover_path: string | null; upcoming_sessions: number; groups: number;
  demo?: boolean; min_price?: number | null; next_session_at?: string | null;
};
const nextFmt = new Intl.DateTimeFormat("ar-DZ", { weekday: "long", hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Africa/Algiers" });

export function PoolCard({ p }: { p: PoolRow }) {
  return (
    <Link href={`/pools/${p.id}`} className="pool-card">
      <div className="ph">
        {p.demo && <span className="demo-tag">تجريبي</span>}
        {p.cover_path
          ? <img src={photoUrl(p.cover_path)} alt={p.name} loading="lazy" />
          : <PoolArt seed={p.id} lanes={p.lanes} title={p.name} />}
      </div>
      <div className="bd">
        <div className="row"><h3>{p.name}</h3>{p.verified && <span className="sp"><Verified /></span>}</div>
        <p className="meta">{p.wilaya}، مسبح {p.kind === "public" ? "عمومي" : "خاص"}{p.lanes ? `، ${p.lanes} أروقة` : ""}</p>
        {p.next_session_at && <p className="next">الحصة القادمة: {nextFmt.format(new Date(p.next_session_at))}{p.min_price ? `، من ${p.min_price.toLocaleString("fr-FR")} دج` : ""}</p>}
        <div className="facts">
          <span className="chip">{p.upcoming_sessions ? `$حصص قادمة: {p.upcoming_sessions}` : "لا حصص منشورة"}</span>
          {p.groups > 0 && <span className="chip">أفواج الأطفال: {p.groups}</span>}
          {p.opening_hours && <span className="chip">{p.opening_hours}</span>}
        </div>
      </div>
    </Link>
  );
}
