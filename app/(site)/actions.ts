"use server";
import { runRpc } from "@/lib/rpc";

export async function requestBooking(form: FormData) {
  await runRpc("request_booking", { p_session: String(form.get("session")) }, "/", "أُرسل طلب الحجز إلى المدرب");
}
