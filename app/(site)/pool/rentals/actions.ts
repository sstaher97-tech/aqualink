"use server";
import { runRpc } from "@/lib/rpc";

const ALLOWED = new Set(["confirm_rental", "hand_over_rental", "record_return"]);
export async function step(form: FormData) {
  const fn = String(form.get("fn"));
  if (!ALLOWED.has(fn)) throw new Error("bad step");
  await runRpc(fn, { p_rental: String(form.get("id")) }, "/pool/rentals", "حُدّثت حالة الطلب");
}
export async function inspect(form: FormData) {
  const result = String(form.get("result"));
  if (!["ok", "damaged", "missing"].includes(result)) throw new Error("bad result");
  await runRpc("inspect_rental", { p_rental: String(form.get("id")), p_result: result, p_note: String(form.get("note") ?? "").trim() || null },
    "/pool/rentals", "حُفظ الفحص وأُغلق الطلب");
}
