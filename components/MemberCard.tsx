import QRCode from "qrcode";

export type MemberCardData = {
  name: string; memberNo: string; birthYear: number;
  group?: string | null; level?: "beginner" | "intermediate" | "advanced" | null;
  facility?: string | null; wilaya?: string | null; season?: string | null;
  medical: boolean; emergency: boolean;
};
const LEVEL = { beginner: "مبتدئ", intermediate: "متوسط", advanced: "متقدم" } as const;

// A lane rope along the bottom edge of the front: the identity's pool-from-above motif.
const Rope = () => (
  <svg className="mc-rope" viewBox="0 0 856 20" preserveAspectRatio="none" aria-hidden="true">
    <line x1="0" x2="856" y1="10" y2="10" strokeWidth="9" strokeDasharray="16 10" stroke="#e2453a" />
    <line x1="13" x2="856" y1="10" y2="10" strokeWidth="9" strokeDasharray="10 16" stroke="#ffffff" strokeOpacity=".9" />
  </svg>
);

/** Both faces of the swimmer's card, at ID-1 proportions (85.6 × 54 mm). The QR holds only the member number. */
export async function MemberCard({ d }: { d: MemberCardData }) {
  const qr = await QRCode.toString(d.memberNo, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#0a2a4a", light: "#ffffff" } });
  const age = new Date().getFullYear() - d.birthYear;
  const initials = d.name.trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0)).join(" ");
  return (
    <>
      <div className="mc mc-front" role="group" aria-label={`بطاقة السبّاح: ${d.name}`}>
        <Rope />
        <div className="mc-top">
          <img src="/logo-128.png" alt="" width={34} height={34} />
          <div><b>AquaLink</b><span>بطاقة سبّاح</span></div>
          <span className="mc-season">{d.season ?? "موسم غير محدد"}</span>
        </div>
        <div className="mc-mid">
          <div className="mc-ava" aria-hidden="true">{initials}</div>
          <div>
            <div className="mc-name">{d.name}</div>
            <div className="mc-sub">{d.group ? d.group : "غير مسجّل في فوج"}{d.level ? <span className={`mc-level ${d.level}`}>{LEVEL[d.level]}</span> : null}</div>
            <div className="mc-sub dim">{d.facility ? `${d.facility}${d.wilaya ? `، ${d.wilaya}` : ""}` : ""}</div>
          </div>
        </div>
        <div className="mc-bot">
          <div>
            <span className="mc-label">رقم العضوية</span>
            <div className="mc-no" dir="ltr">{d.memberNo}</div>
            <span className="mc-label">{age} سنوات</span>
          </div>
          <div className="mc-qr" role="img" aria-label={`رمز العضوية ${d.memberNo}`} dangerouslySetInnerHTML={{ __html: qr }} />
        </div>
      </div>

      <div className="mc mc-back" role="group" aria-label="ظهر البطاقة">
        <div className="mc-band" />
        <div className="mc-back-in">
          <div className="mc-checks">
            <span className={d.medical ? "yes" : "no"}>{d.medical ? "الشهادة الطبية مقدّمة" : "الشهادة الطبية غير مقدّمة"}</span>
            <span className={d.emergency ? "yes" : "no"}>{d.emergency ? "اتصال الطوارئ مسجّل" : "اتصال الطوارئ غير مسجّل"}</span>
          </div>
          <ul className="mc-rules">
            <li>لا دخول إلى الحوض دون حضور المنقذ أو المدرب.</li>
            <li>النظارات والقبعة ضروريتان في كل حصة.</li>
            <li>في الطوارئ تتصل إدارة المسبح بوليّ السبّاح.</li>
          </ul>
          <p className="mc-found">إن عُثر على هذه البطاقة، تُسلَّم لإدارة {d.facility ?? "المسبح"}.</p>
          <div className="mc-foot"><span dir="ltr">{d.memberNo}</span><span>صالحة لموسم {d.season ?? "—"}</span></div>
        </div>
      </div>
    </>
  );
}
