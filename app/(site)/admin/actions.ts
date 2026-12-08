"use server";
import { runRpc } from "@/lib/rpc";
export async function verify(form: FormData) {
  const kind = String(form.get("kind"));
  if (kind !== "facility" && kind !== "coach") throw new Error("bad kind");
  await runRpc("set_verified", { p_kind: kind, p_id: String(form.get("id")), p_value: true }, "/admin", "وُثّق الحساب");
}

export async function createFacility(form: FormData) {
  await runRpc("admin_create_facility", {
    p_name: String(form.get("name") ?? "").trim(), p_wilaya: Number(form.get("wilaya")),
    p_kind: form.get("kind") === "private" ? "private" : "public",
    p_operator_email: String(form.get("operator") ?? "").trim() || null, p_verified: form.get("verified") === "on",
  }, "/admin", "أُضيف المسبح، ويظهر الآن في الدليل");
}
