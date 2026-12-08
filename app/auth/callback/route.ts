import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseServer } from "@/lib/supabase/server";

// Handles email confirmation and password-reset links (PKCE "code" or "token_hash" style).
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const next = url.searchParams.get("next") ?? "/";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const supabase = await supabaseServer();
  let ok = false;
  if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash && type) ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  if (ok) return NextResponse.redirect(new URL(safeNext, url.origin));
  return NextResponse.redirect(new URL("/login?err=" + encodeURIComponent("انتهت صلاحية الرابط أو استُعمل من قبل. ادخل بكلمة مرورك أو اطلب رابطاً جديداً"), url.origin));
}
