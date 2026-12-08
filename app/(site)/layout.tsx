import { supabaseConfigured } from "@/lib/env";
import { SetupNotice } from "@/components/SetupNotice";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  if (!supabaseConfigured()) return <main><SetupNotice /></main>;
  return (<><SiteHeader />{children}<SiteFooter /></>);
}
