import { loadKid } from "@/lib/kid";
import { kidLogout } from "../login/actions";

export const dynamic = "force-dynamic";

export default async function KidProfile() {
  const { child } = await loadKid();
  const age = new Date().getFullYear() - child.birth_year;
  return (
    <>
      <h1>ملفي</h1>
      <div className="ava">{child.full_name.trim().charAt(0)}</div>
      <div style={{ textAlign: "center", fontSize: 20, fontWeight: 700 }}>{child.full_name}</div>
      <div className="meta" style={{ textAlign: "center", marginBottom: 10 }}>{age} سنوات</div>
      <div className="card">
        <div className="kv"><span>رقم العضوية</span><span dir="ltr">{child.member_no}</span></div>
        <div className="kv"><span>معرّف الدخول</span><span dir="ltr" style={{ overflowWrap: "anywhere" }}>{child.login_id}</span></div>
        <div className="kv"><span>الشهادة الطبية</span><span>{child.medical_certificate ? "مقدّمة" : "غير مقدّمة"}</span></div>
        <div className="kv" style={{ border: 0 }}><span>اتصال الطوارئ</span><span>{child.emergency_contact_set ? "مسجّل" : "غير مسجّل"}</span></div>
      </div>
      <p className="meta" style={{ textAlign: "center" }}>لتغيير بياناتك اطلب ذلك من وليّك.</p>
      <form action={kidLogout}><button className="btn" style={{ width: "100%" }} type="submit">تسجيل الخروج</button></form>
    </>
  );
}
