import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "@/lib/env";

export const dynamic = "force-dynamic";

/** Configuration check for the operator. Reports only whether things work, never a key's value. */
export async function GET() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  const out: Record<string, unknown> = {
    supabase_host: new URL(SUPABASE_URL).host,
    public_key: SUPABASE_ANON_KEY ? "set" : "missing",
    server_key: key ? (key.startsWith("sb_secret_") ? "set (sb_secret)" : key.startsWith("eyJ") ? "set (legacy service_role JWT)" : key.startsWith("sb_publishable_") ? "WRONG: this is the publishable key, not the secret key" : "set (unknown format)") : "missing",
    server_key_length: key.length,
  };
  if (key) {
    try {
      const admin = createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
      const { error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
      out.server_key_works_for_accounts = error ? `no: ${error.message}` : "yes";
      const { error: e2 } = await admin.from("app_settings").select("key").limit(1);
      out.server_key_works_for_database = e2 ? `no: ${e2.message}` : "yes";
    } catch (e) {
      out.server_key_works_for_accounts = `no: ${(e as Error).message}`;
    }
  }
  return NextResponse.json(out, { headers: { "cache-control": "no-store" } });
}
