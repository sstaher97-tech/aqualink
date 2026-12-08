"use client";
import { SetupNotice } from "@/components/SetupNotice";

export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  if (error.message === "SUPABASE_NOT_CONFIGURED") return <SetupNotice />;
  return (
    <div className="card" style={{ maxWidth: 560, margin: "40px auto" }}>
      <h1>حدث خطأ غير متوقع</h1>
      <p className="meta">أعد المحاولة. إن تكرّر الخطأ، أرسل هذا الرمز للدعم: <span dir="ltr">{error.digest ?? "—"}</span></p>
      <button className="btn p" onClick={reset}>إعادة المحاولة</button>
    </div>
  );
}
