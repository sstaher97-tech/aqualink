import ar from "@/messages/ar.json";

// Arabic is the launch language. French and English files follow the same keys (messages/fr.json, messages/en.json).
export const locale = "ar" as const;
export const dir = "rtl" as const;
export const m = ar;

const KNOWN = Object.keys(ar.errors);
/** Turns a database exception (raised by our SQL functions) into a user-facing Arabic message. */
export function errorMessage(err: { message?: string; code?: string } | null): string {
  if (!err) return "";
  if (err.code === "42501") return ar.errors.forbidden;
  const key = KNOWN.find((k) => err.message?.includes(k));
  return (ar.errors as Record<string, string>)[key ?? "unknown"];
}

export const dzd = (n: number) => `${n.toLocaleString("fr-FR")} دج`;
export const when = (iso: string) =>
  new Intl.DateTimeFormat("ar-DZ", { weekday: "long", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Algiers" }).format(new Date(iso));
