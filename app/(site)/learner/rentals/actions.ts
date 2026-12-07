"use server";
import { runRpc } from "@/lib/rpc";
export async function requestRental(form: FormData) {
  await runRpc("request_rental", { p_type: String(form.get("type")) }, "/learner/rentals", "أُرسل طلب الكراء إلى المسبح");
}
export async function cancelRental(form: FormData) {
  await runRpc("cancel_rental", { p_rental: String(form.get("id")) }, "/learner/rentals", "أُلغي الطلب");
}
