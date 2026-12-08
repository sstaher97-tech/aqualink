import "server-only";
import { headers } from "next/headers";
/** The site's public address, taken from the request (works on Vercel and locally). */
export async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
}
export const safeNext = (n: unknown) => { const s = String(n ?? "/"); return s.startsWith("/") && !s.startsWith("//") ? s : "/"; };
