"use server";
import { runRpc } from "@/lib/rpc";
export async function cancelBooking(form: FormData) {
  await runRpc("cancel_booking", { p_booking: String(form.get("id")) }, "/learner/bookings", "أُلغي الحجز");
}
