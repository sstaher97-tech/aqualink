"use server";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

const fail = (msg: string) => redirect(`/kid/login?err=${encodeURIComponent(msg)}`);

export async function kidLogin(form: FormData) {
  const login = String(form.get("login") ?? "").trim().toLowerCase();
  const code = String(form.get("code") ?? "").trim().toUpperCase();
  if (!login || !code) fail("اكتب المعرّف والرمز");
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signInWithPassword({ email: login, password: code });
  if (error || !data.user) fail("المعرّف أو الرمز غير صحيح. اطلب من وليّك التحقق.");
  const { data: p } = await supabase.from("profiles").select("role").eq("id", data.user!.id).single();
  if (p?.role !== "child") { await supabase.auth.signOut(); fail("هذا الدخول مخصّص لحسابات السبّاحين الأطفال"); }
  redirect("/kid");
}

export async function kidLogout() {
  const supabase = await supabaseServer();
  await supabase.auth.signOut();
  redirect("/kid/login");
}
