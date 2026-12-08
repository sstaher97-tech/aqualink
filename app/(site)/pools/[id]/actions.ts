"use server";
import { runRpc } from "@/lib/rpc";

export async function requestBooking(form: FormData) {
  const pool = String(form.get("pool"));
  const back = /^[0-9a-f-]{36}$/i.test(pool) ? `/pools/${pool}` : "/pools";
  await runRpc("request_booking", { p_session: String(form.get("session")) }, back, "أُرسل طلب الحجز إلى المدرب");
}
