import "server-only";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/session";
import { errorMessage } from "@/lib/i18n";

/** Call a database function as the signed-in user and come back to `back` with a success or error message.
 *  Permission checks live in the SQL functions; this only relays the result. */
export async function runRpc(fn: string, args: Record<string, unknown>, back: string, okText: string): Promise<never> {
  const { supabase, user } = await currentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(back)}`);
  const { error } = await supabase.rpc(fn, args);
  revalidatePath(back);
  const qs = error ? `err=${encodeURIComponent(errorMessage(error))}` : `ok=${encodeURIComponent(okText)}`;
  redirect(`${back}?${qs}`);
}
