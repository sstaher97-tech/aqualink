// Re-mounts on every navigation: a short fade so page changes feel continuous.
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return <main className="page-enter">{children}</main>;
}
