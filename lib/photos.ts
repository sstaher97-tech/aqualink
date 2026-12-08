import { SUPABASE_URL } from "@/lib/env";
export const BUCKET = "facility-photos";
export const photoUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path.split("/").map(encodeURIComponent).join("/")}`;
