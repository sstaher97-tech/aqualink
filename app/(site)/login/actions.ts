"use server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { supabaseServer } from "@/lib/supabase/server";

export async function sendLink(form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const fullName = String(form.get("full_name") ?? "").trim().slice(0, 80);
  const next = String(form.get("next") ?? "/");
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) redirect(`/login?err=${encodeURIComponent("بريد إلكتروني غير صالح")}`);
  // the site's own address, from the request: no NEXT_PUBLIC_SITE_URL needed
  const h = await headers();
  const origin = process.env.NEXT_PUBLIC_SITE_URL || `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(safeNext)}`,
      data: fullName ? { full_name: fullName } : undefined,
    },
  });
  if (error) redirect(`/login?err=${encodeURIComponent("تعذّر إرسال الرابط، حاول بعد قليل")}`);
  redirect("/login?sent=1");
}
