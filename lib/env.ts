/** NEXT_PUBLIC_* values are baked in at build time: after adding them in Vercel you must redeploy. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
export const supabaseConfigured = () => /^https:\/\/.+/.test(SUPABASE_URL) && SUPABASE_ANON_KEY.length > 20;
export class NotConfiguredError extends Error {
  constructor() { super("SUPABASE_NOT_CONFIGURED"); this.name = "NotConfiguredError"; }
}
