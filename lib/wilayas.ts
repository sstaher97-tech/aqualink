import { WILAYAS, type Wilaya } from "@/lib/wilayas-data";
export type { Wilaya };
/** The 69 wilayas, from the app itself (the database holds the same list for references). */
export async function getWilayas(): Promise<Wilaya[]> { return WILAYAS; }
export const wilayaLabel = (w: Wilaya) => `${String(w.code).padStart(2, "0")} ${w.name_ar}`;
export const wilayaByCode = (c: number | string | null | undefined) => WILAYAS.find((w) => String(w.code) === String(c));
