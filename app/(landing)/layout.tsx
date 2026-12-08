import { supabaseConfigured } from "@/lib/env";
import { SetupNotice } from "@/components/SetupNotice";
import { SiteHeader, SiteFooter } from "@/components/SiteHeader";

export default async function LandingLayout({ children }: { children: React.ReactNode }) {
  if (!supabaseConfigured()) return <main><SetupNotice /></main>;
  return (<><SiteHeader /><main className="full">{children}</main><SiteFooter /></>);
}
