"use server";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { siteOrigin, safeNext } from "@/lib/origin";

const back = (mode: string, q: Record<string, string>): never =>
  redirect(`/login?${new URLSearchParams({ mode, ...q }).toString()}`);

function authError(msg = ""): string {
  if (/invalid login credentials/i.test(msg)) return "البريد أو كلمة المرور غير صحيحة";
  if (/email not confirmed/i.test(msg)) return "أكّد بريدك أولاً: افتح الرسالة التي وصلتك واضغط الرابط";
  if (/already registered|already exists/i.test(msg)) return "هذا البريد مسجّل. ادخل بكلمة مرورك أو استرجعها";
  if (/rate limit|too many/i.test(msg)) return "محاولات كثيرة. انتظر دقائق ثم أعد المحاولة";
  if (/password/i.test(msg)) return "كلمة المرور ضعيفة: 8 أحرف على الأقل";
  return "تعذّر الإجراء، حاول بعد قليل";
}
const validEmail = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);

export async function signIn(form: FormData) {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = safeNext(form.get("next"));
  if (!validEmail(email) || !password) back("in", { err: "اكتب البريد وكلمة المرور", next });
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) back("in", { err: authError(error.message), next, email });
  const { data: p } = await supabase.from("profiles").select("role").eq("id", data.user!.id).single();
  if (p?.role === "child") redirect("/kid");
  redirect(next);
}

export async function signUp(form: FormData) {
  const name = String(form.get("full_name") ?? "").trim().slice(0, 80);
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = safeNext(form.get("next"));
  if (name.length < 2) back("up", { err: "اكتب اسمك الكامل", next });
  if (!validEmail(email)) back("up", { err: "بريد إلكتروني غير صالح", next });
  if (password.length < 8) back("up", { err: "كلمة المرور 8 أحرف على الأقل", next });
  if (password !== String(form.get("password2") ?? "")) back("up", { err: "كلمتا المرور غير متطابقتين", next });
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: { data: { full_name: name }, emailRedirectTo: `${await siteOrigin()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error) back("up", { err: authError(error.message), next });
  if (data.session) redirect(next);                 // email confirmation turned off: signed in at once
  back("in", { sent: "confirm", email });           // confirmation on: wait for the email
}

export async function forgotPassword(form: FormData) {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!validEmail(email)) back("reset", { err: "اكتب بريدك الإلكتروني" });
  const supabase = await supabaseServer();
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${await siteOrigin()}/auth/callback?next=/account/password` });
  back("in", { sent: "reset", email });             // same answer whether or not the account exists
}
