import "server-only";
import { cache } from "react";
import { supabaseServer } from "@/lib/supabase/server";

export type Wilaya = { code: number; name_ar: string; name_fr: string };
/** The 69 wilayas, read once per request. */
export const getWilayas = cache(async (): Promise<Wilaya[]> => {
  const supabase = await supabaseServer();
  const { data } = await supabase.from("wilayas").select("code, name_ar, name_fr").order("code");
  return (data ?? []) as Wilaya[];
});
export const wilayaLabel = (w: Wilaya) => `${String(w.code).padStart(2, "0")} ${w.name_ar}`;
