"use client";
import { useEffect } from "react";

/** Shared error screen. Shows the technical message so a screenshot is enough to diagnose the problem. */
export function ErrorView({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  const where = error.digest ? `الخادم، الرمز ${error.digest}` : "الجهاز";
  return (
    <div className="card" style={{ maxWidth: 560, margin: "40px auto", display: "grid", gap: 12 }}>
      <h1>حدث خطأ غير متوقع</h1>
      <p className="meta">أعد المحاولة. إن تكرّر الخطأ، أرسل لقطة من هذه الشاشة.</p>
      <div className="cred" style={{ fontSize: 13 }}>
        {`[${where}] ${error.name}: ${error.message}`.slice(0, 400)}
        {typeof navigator !== "undefined" ? `\n${navigator.userAgent}` : ""}
      </div>
      <button className="btn p" onClick={reset}>إعادة المحاولة</button>
    </div>
  );
}
