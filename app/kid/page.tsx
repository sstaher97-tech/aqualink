import QRCode from "qrcode";
import { loadKid, nextSlot, slotText } from "@/lib/kid";
import { m } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function KidCard() {
  const { child, group } = await loadKid();
  // the QR carries only the membership number: no name, age or contact data
  const qr = await QRCode.toString(child.member_no, { type: "svg", margin: 0, errorCorrectionLevel: "M" });
  return (
    <>
      <h1>بطاقتي</h1>
      <div className="mcard">
        <div className="row"><img src="/logo-128.png" alt="" width={40} height={40} /><b style={{ fontSize: 18 }}>AquaLink</b><span className="sp lt">بطاقة سبّاح {group?.season ?? ""}</span></div>
        <div style={{ marginTop: 16, fontSize: 23, fontWeight: 700 }}>{child.full_name}</div>
        <div className="lt">{group ? `${group.name} · ${m.level[group.level]}` : "غير مسجّل في فوج بعد"}</div>
        <div className="lt">{group?.facility.name}</div>
        <div className="row" style={{ marginTop: 12 }}>
          <span dir="ltr" style={{ fontFamily: "ui-monospace,monospace", letterSpacing: ".1em" }}>{child.member_no}</span>
          <span className="sp lt">{child.medical_certificate ? "الشهادة الطبية مقدّمة" : "الشهادة الطبية غير مقدّمة"}</span>
        </div>
        <div className="qr" role="img" aria-label={`رمز العضوية ${child.member_no}`} dangerouslySetInnerHTML={{ __html: qr }} />
      </div>
      <p className="meta" style={{ textAlign: "center" }}>اعرض الرمز على شباك المسبح عند الدخول</p>
      {group && <div className="card"><span className="meta">حصتك القادمة</span><div style={{ fontSize: 18, fontWeight: 700 }}>{slotText(nextSlot(group))}</div></div>}
    </>
  );
}
