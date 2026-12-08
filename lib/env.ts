// Public project values. They are safe to ship: every browser receives them, and the database's
// row level security is what protects the data. The SECRET key is never stored here (Vercel only).
const DEFAULT_URL = "https://modabyevtttcktldnqmx.supabase.co";
const DEFAULT_PUBLISHABLE_KEY = "sb_publishable_z77by4QkU5mGVsYAHZDp-Q__kJXOqw6";

/** Env vars (if set in Vercel) take precedence over the defaults above. NEXT_PUBLIC_* are baked in at build time. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || DEFAULT_URL;
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || DEFAULT_PUBLISHABLE_KEY;
export const supabaseConfigured = () => /^https?:\/\/.+/.test(SUPABASE_URL) && SUPABASE_ANON_KEY.length > 20;
export class NotConfiguredError extends Error {
  constructor() { super("SUPABASE_NOT_CONFIGURED"); this.name = "NotConfiguredError"; }
}
