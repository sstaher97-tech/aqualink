"use client";
import { SetupNotice } from "@/components/SetupNotice";
import { ErrorView } from "@/components/ErrorView";

export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  if (error.message === "SUPABASE_NOT_CONFIGURED") return <SetupNotice />;
  return <ErrorView error={error} reset={reset} />;
}
