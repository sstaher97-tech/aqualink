import "./kid.css";
import type { Metadata } from "next";
import { KidNav } from "./nav";
import { supabaseConfigured } from "@/lib/env";
import { SetupNotice } from "@/components/SetupNotice";

export const metadata: Metadata = { title: "AquaLink سبّاح", manifest: "/manifest.webmanifest", appleWebApp: { capable: true, title: "AquaLink", statusBarStyle: "black-translucent" } };

export default function KidLayout({ children }: { children: React.ReactNode }) {
  if (!supabaseConfigured()) return <SetupNotice />;
  return (
    <div className="kapp">
      <div className="kscr">{children}</div>
      <KidNav />
    </div>
  );
}
