"use client";
import { useRef, useState, useTransition } from "react";
import { uploadPhotos } from "@/app/(site)/pool/facility/actions";

/** Resizes photos in the browser (longest side 1800px, JPEG) so uploads stay small on mobile data. */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return file;
  const k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const blob: Blob | null = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.82));
  return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
}

export function PhotoUpload({ facilityId }: { facilityId: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [picked, setPicked] = useState(0);
  return (
    <form
      className="card"
      style={{ display: "grid", gap: 12 }}
      action={(fd) => start(async () => {
        const files = input.current?.files ? Array.from(input.current.files).slice(0, 8) : [];
        const out = new FormData();
        out.set("id", facilityId);
        for (const f of files) out.append("photos", await shrink(f));
        await uploadPhotos(out);
      })}
    >
      <h3>إضافة صور</h3>
      <p className="meta">صور حقيقية للمسبح من التقاطكم أو بإذن صاحبها. تظهر أول صورة غلافاً في الدليل. حتى 8 صور في كل مرة.</p>
      <input ref={input} type="file" name="photos" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => setPicked(e.target.files?.length ?? 0)} />
      <button className="btn p" type="submit" disabled={pending || picked === 0}>{pending ? "جارٍ الرفع…" : picked ? `رفع ${picked} صور` : "اختر صوراً أولاً"}</button>
    </form>
  );
}
