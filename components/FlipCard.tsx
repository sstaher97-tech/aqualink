"use client";
import { useState } from "react";

/** Tap to turn the card over: the motion shows what changed (front ↔ back). */
export function FlipCard({ children }: { children: React.ReactNode }) {
  const [back, setBack] = useState(false);
  return (
    <div className="mc-wrap">
      <div className={`mc-flip${back ? " is-back" : ""}`}>{children}</div>
      <button type="button" className="btn" onClick={() => setBack((b) => !b)} aria-pressed={back}>
        {back ? "الوجه الأمامي" : "اقلب البطاقة"}
      </button>
    </div>
  );
}
