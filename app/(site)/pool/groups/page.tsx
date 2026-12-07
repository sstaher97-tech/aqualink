import { currentUser } from "@/lib/session";
import { Flash } from "@/components/Flash";
import { decideEnrollment, createGroup } from "./actions";

export const dynamic = "force-dynamic";
const DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
type Search = Promise<{ ok?: string; err?: string }>;

export default async function PoolGroups({ searchParams }: { searchParams: Search }) {
  const sp = await searchParams;
  const { supabase, user } = await currentUser();
  const { data: staff } = await supabase.from("facility_staff").select("facility_id, facility:facilities(name)").eq("user_id", user!.id);
  const fids = (staff ?? []).map((s) => s.facility_id);
  const [{ data: groups }, { data: seats }, { data: coaches }] = await Promise.all([
    supabase.from("swim_groups").select("id, name, capacity, min_age, max_age, facility_id").in("facility_id", fids),
    supabase.from("group_availability").select("*"),
    supabase.from("coach_facilities").select("coach_id, facility_id").in("facility_id", fids).eq("approved", true),
  ]);
  const gids = (groups ?? []).map((g) => g.id);
  const { data: reqs } = await supabase.from("group_enrollments")
    .select("id, group_id, child:child_profiles(full_name, birth_year, medical_certificate)").in("group_id", gids).eq("status", "requested");
  const { data: names } = await supabase.from("coach_directory").select("coach_id, full_name").in("coach_id", (coaches ?? []).map((c) => c.coach_id));
  const taken = new Map((seats ?? []).map((s) => [s.group_id, s.active as number]));
  const year = new Date().getFullYear();
  type Q = { id: string; group_id: string; child: { full_name: string; birth_year: number; medical_certificate: boolean } };
  return (
    <>
      <h1>تسجيلات الأفواج</h1>
      <Flash ok={sp.ok} err={sp.err} />
      <div className="list">
        {((reqs ?? []) as unknown as Q[]).map((r) => {
          const g = (groups ?? []).find((x) => x.id === r.group_id)!;
          return (
            <form action={decideEnrollment} className="card row" key={r.id}>
              <div><b>{r.child.full_name}</b> <span className="meta">{year - r.child.birth_year} سنوات · {r.child.medical_certificate ? "الشهادة الطبية مقدّمة" : "الشهادة الطبية غير مقدّمة"}</span>
                <div className="meta">{g.name} ({taken.get(g.id) ?? 0}/{g.capacity})</div></div>
              <input type="hidden" name="id" value={r.id} />
              <button className="btn p sp" name="approve" value="1" type="submit">قبول</button>
              <button className="btn d" name="approve" value="0" type="submit">رفض</button>
            </form>
          );
        })}
        {(reqs ?? []).length === 0 && <div className="empty">لا طلبات تسجيل.</div>}
      </div>
      <div className="two" style={{ marginTop: 24 }}>
        <div className="list" style={{ alignContent: "start" }}>
          {(groups ?? []).map((g) => <div className="card row" key={g.id}><b>{g.name}</b><span className="meta">{g.min_age}–{g.max_age} سنوات</span><span className="sp">{taken.get(g.id) ?? 0}/{g.capacity}</span></div>)}
        </div>
        <form action={createGroup} className="card" style={{ display: "grid", gap: 10 }}>
          <h3 style={{ margin: 0 }}>فوج جديد</h3>
          <div><label htmlFor="g-f">المنشأة</label><select id="g-f" name="facility">{(staff ?? []).map((s) => <option key={s.facility_id} value={s.facility_id}>{(s.facility as unknown as { name: string }).name}</option>)}</select></div>
          <div><label htmlFor="g-n">الاسم</label><input id="g-n" name="name" required maxLength={60} /></div>
          <div><label htmlFor="g-c">المدرب</label><select id="g-c" name="coach" required>{(names ?? []).map((c) => <option key={c.coach_id} value={c.coach_id}>{c.full_name}</option>)}</select></div>
          <div className="fields">
            <div><label htmlFor="g-l">المستوى</label><select id="g-l" name="level"><option value="beginner">مبتدئ</option><option value="intermediate">متوسط</option><option value="advanced">متقدم</option></select></div>
            <div><label htmlFor="g-a1">من سن</label><input id="g-a1" name="min_age" type="number" min={3} max={17} defaultValue={6} /></div>
            <div><label htmlFor="g-a2">إلى سن</label><input id="g-a2" name="max_age" type="number" min={3} max={17} defaultValue={10} /></div>
            <div><label htmlFor="g-cap">السعة</label><input id="g-cap" name="capacity" type="number" min={1} max={30} defaultValue={12} /></div>
          </div>
          <div><label htmlFor="g-s">الموسم</label><input id="g-s" name="season" defaultValue={`${year}–${year + 1}`} /></div>
          <div className="fields">
            <div><label htmlFor="g-d">يوم الحصة</label><select id="g-d" name="weekday">{DAYS.map((d, i) => <option key={i} value={i}>{d}</option>)}</select></div>
            <div><label htmlFor="g-st">من</label><input id="g-st" name="start" type="time" defaultValue="17:00" /></div>
            <div><label htmlFor="g-en">إلى</label><input id="g-en" name="end" type="time" defaultValue="18:00" /></div>
          </div>
          <div><label htmlFor="g-fo">محور الحصة</label><input id="g-fo" name="focus" maxLength={120} placeholder="الطفو والتنفس" /></div>
          <button className="btn p" type="submit">إنشاء الفوج</button>
        </form>
      </div>
    </>
  );
}
