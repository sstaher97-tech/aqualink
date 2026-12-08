import { APK_URL, inApp } from "@/lib/app";

/** Download button for the swimmer's Android app. Hidden when the page is already inside the app. */
export async function AppDownload({ variant = "button" }: { variant?: "button" | "panel" }) {
  if (await inApp()) return null;
  const link = (
    <a className="btn p" href={APK_URL} download>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.6 9.48l1.84-3.18a.4.4 0 0 0-.69-.4l-1.87 3.23a11.4 11.4 0 0 0-9.76 0L5.25 5.9a.4.4 0 0 0-.69.4L6.4 9.48A10.8 10.8 0 0 0 1 18h22a10.8 10.8 0 0 0-5.4-8.52zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z" /></svg>
      تحميل تطبيق السبّاح لأندرويد
    </a>
  );
  if (variant === "button") return link;
  return (
    <div className="card app-panel">
      <div>
        <h3>تطبيق السبّاح على الهاتف</h3>
        <p className="meta">يعرض بطاقة طفلك وبرنامجه وفوجه ونتائجه. يدخل الطفل بالمعرّف والرمز اللذين تولّدهما له هنا.</p>
        <p className="meta">عند التثبيت قد يطلب الهاتف السماح بتثبيت تطبيقات من هذا المصدر: اسمح بذلك مرة واحدة.</p>
      </div>
      {link}
    </div>
  );
}
