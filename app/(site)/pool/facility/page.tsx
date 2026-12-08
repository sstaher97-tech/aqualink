import Link from "next/link";
import { currentUser } from "@/lib/session";
import { Flash } from "@/components/Flash";
import { PhotoUpload } from "@/components/PhotoUpload";
import { getWilayas, wilayaLabel } from "@/lib/wilayas";
import { photoUrl } from "@/lib/photos";
import { saveFacility, deletePhoto, makeCover } from "./actions";

export const dynamic = "force-dynamic";
type S = Promise<{ ok?: string; err?: string; f?: string }>;

export default async function MyFacility({ searchParams }: { searchParams: S }) {
  const sp = await searchParams;
  const { supabase, user } = await currentUser();
  const { data: staff } = await supabase.from("facility_staff").select("facility_id").eq("user_id", user!.id);
  const ids = (staff ?? []).map((s) => s.facility_id);
  if (!ids.length) return <div className="empty">حسابك غير مرتبط بأي منشأة بعد. تربطه الإدارة.</div>;
  const fid = ids.includes(sp.f ?? "") ? sp.f! : ids[0];
  const [{ data: f }, { data: photos }, wilayas] = await Promise.all([
    supabase.from("facilities").select("*").eq("id", fid).single(),
    supabase.from("facility_photos").select("id, path, sort").eq("facility_id", fid).order("sort").order("created_at"),
    getWilayas(),
  ]);
  if (!f) return <div className="empty">المنشأة غير موجودة.</div>;
  return (
    <>
      <div className="page-head"><div><h1>{f.name}</h1><p>ما تكتبه هنا يظهر للزوار في صفحة المسبح.</p></div><Link className="btn sp" href={`/pools/${f.id}`}>عرض صفحة المسبح</Link></div>
      <Flash ok={sp.ok} err={sp.err} />
      <div className="two">
        <form action={saveFacility} className="card" style={{ display: "grid", gap: 14 }}>
          <input type="hidden" name="id" value={f.id} />
          <div><label htmlFor="f-n">اسم المنشأة</label><input id="f-n" name="name" defaultValue={f.name} required maxLength={120} /></div>
          <div className="fields">
            <div><label htmlFor="f-w">الولاية</label><select id="f-w" name="wilaya_code" defaultValue={f.wilaya_code ?? ""}>
              <option value="">اختر الولاية</option>{wilayas.map((w) => <option key={w.code} value={w.code}>{wilayaLabel(w)}</option>)}</select></div>
            <div><label htmlFor="f-l">عدد الأروقة</label><input id="f-l" name="lanes" type="number" min={1} max={20} defaultValue={f.lanes ?? ""} /></div>
          </div>
          <div><label htmlFor="f-a">العنوان</label><input id="f-a" name="address" defaultValue={f.address ?? ""} maxLength={160} placeholder="الحي، البلدية" /></div>
          <div><label htmlFor="f-h">أوقات الفتح</label><input id="f-h" name="opening_hours" defaultValue={f.opening_hours ?? ""} maxLength={60} placeholder="08:00 – 20:00" /></div>
          <div><label htmlFor="f-d">وصف المسبح</label><textarea id="f-d" name="description" defaultValue={f.description ?? ""} maxLength={800} placeholder="طول الحوض، العمق، المرافق، المواقف…" /></div>
          <div><label htmlFor="f-x">إشعار للزوار (غلق مؤقت، صيانة). اتركه فارغاً لإزالته</label><textarea id="f-x" name="notice" defaultValue={f.notice ?? ""} maxLength={300} /></div>
          <button className="btn p" type="submit">حفظ التغييرات</button>
        </form>
        <div className="list" style={{ alignContent: "start" }}>
          <PhotoUpload facilityId={f.id} />
          <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))" }}>
            {(photos ?? []).map((p, i) => (
              <div key={p.id} className="card" style={{ padding: 8 }}>
                <img src={photoUrl(p.path)} alt="" style={{ aspectRatio: "4/3", objectFit: "cover", borderRadius: 8, width: "100%" }} loading="lazy" />
                <div className="row" style={{ marginTop: 8 }}>
                  {i === 0 ? <span className="chip ok">الغلاف</span> : (
                    <form action={makeCover}><input type="hidden" name="id" value={f.id} /><input type="hidden" name="photo" value={p.id} /><button className="btn" type="submit" style={{ minHeight: 36, padding: "4px 10px" }}>غلاف</button></form>
                  )}
                  <form action={deletePhoto} className="sp"><input type="hidden" name="id" value={f.id} /><input type="hidden" name="photo" value={p.id} /><button className="btn d" type="submit" style={{ minHeight: 36, padding: "4px 10px" }}>حذف</button></form>
                </div>
              </div>
            ))}
          </div>
          {(photos ?? []).length === 0 && <p className="meta">لا صور بعد. حتى تُضاف، يظهر المسبح برسم من الأعلى يطابق عدد أروقته.</p>}
        </div>
      </div>
    </>
  );
}
