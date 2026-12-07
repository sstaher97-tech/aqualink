"use server";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

export async function sendLink(form: FormData) {
  const email = String(form.get("email") ?? "").trim();
  const fullName = String(form.get("full_name") ?? "").trim().slice(0, 80);
  const next = String(form.get("next") ?? "/");
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) redirect(`/login?err=${encodeURIComponent("بريد إلكتروني غير صالح")}`);
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?next=${encodeURIComponent(safeNext)}`,
      data: fullName ? { full_name: fullName } : undefined,
    },
  });
  if (error) redirect(`/login?err=${encodeURIComponent("تعذّر إرسال الرابط، حاول بعد قليل")}`);
  redirect("/login?sent=1");
}
