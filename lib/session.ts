import { supabaseServer } from "@/lib/supabase/server";

export type Role = "learner" | "coach" | "pool_operator" | "admin" | "child";
export async function currentUser() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, role: null as Role | null, name: null as string | null };
  const { data } = await supabase.from("profiles").select("role, full_name").eq("id", user.id).single();
  return { supabase, user, role: (data?.role ?? null) as Role | null, name: data?.full_name ?? null };
}
