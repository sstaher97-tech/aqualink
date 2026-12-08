"use server";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

export async function setPassword(form: FormData) {
  const p = String(form.get("password") ?? "");
  const fail = (m: string): never => redirect(`/account/password?err=${encodeURIComponent(m)}`);
  if (p.length < 8) fail("8 أحرف على الأقل");
  if (p !== String(form.get("password2") ?? "")) fail("كلمتا المرور غير متطابقتين");
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?mode=reset&err=" + encodeURIComponent("انتهت صلاحية الرابط، اطلب رابطاً جديداً"));
  const { error } = await supabase.auth.updateUser({ password: p });
  if (error) fail("تعذّر الحفظ، جرّب كلمة مرور أخرى");
  redirect("/?ok=1");
}
