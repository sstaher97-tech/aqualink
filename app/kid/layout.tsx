import "./kid.css";
import type { Metadata } from "next";
import { KidNav } from "./nav";

export const metadata: Metadata = { title: "AQUANEX سبّاح", manifest: "/manifest.webmanifest", appleWebApp: { capable: true, title: "AQUANEX", statusBarStyle: "black-translucent" } };

export default function KidLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="kapp">
      <div className="kscr">{children}</div>
      <KidNav />
    </div>
  );
}
