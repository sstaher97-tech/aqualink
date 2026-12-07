"use server";
import { runRpc } from "@/lib/rpc";
export async function decide(form: FormData) {
  const confirm = form.get("confirm") === "1";
  await runRpc("decide_booking", { p_booking: String(form.get("id")), p_confirm: confirm }, "/coach/requests", confirm ? "أُكِّد الحجز" : "رُفض الطلب");
}
