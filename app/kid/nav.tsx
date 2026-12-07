"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS: [string, string, string][] = [
  ["/kid", "بطاقتي", '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 10h6M7 14h4"/>'],
  ["/kid/program", "برنامجي", '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>'],
  ["/kid/group", "فوجي", '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 19c0-3 3-5 6-5s6 2 6 5M15 19c0-2 1.5-4 4-4"/>'],
  ["/kid/results", "نتائجي", '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>'],
  ["/kid/profile", "ملفي", '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'],
];

export function KidNav() {
  const path = usePathname();
  if (path === "/kid/login") return null;
  return (
    <nav className="knav" aria-label="أقسام التطبيق">
      {ITEMS.map(([href, label, svg]) => (
        <Link key={href} href={href} className={path === href ? "on" : ""} aria-current={path === href ? "page" : undefined}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />
          {label}
        </Link>
      ))}
    </nav>
  );
}
