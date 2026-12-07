"use server";
import { runRpc } from "@/lib/rpc";
export async function verify(form: FormData) {
  const kind = String(form.get("kind"));
  if (kind !== "facility" && kind !== "coach") throw new Error("bad kind");
  await runRpc("set_verified", { p_kind: kind, p_id: String(form.get("id")), p_value: true }, "/admin", "وُثّق الحساب");
}
