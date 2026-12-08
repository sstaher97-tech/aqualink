// Laurel mark from the logo: used only for listings the admin has verified.
export function Verified({ label = "موثّق" }: { label?: string }) {
  return (
    <span className="verified">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M5 13l4 4L19 7" />
      </svg>
      {label}
    </span>
  );
}
