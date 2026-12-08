// Aerial view of a pool, drawn per facility when it has no photo yet: lane count is real,
// the water tone is derived from the facility id so every pool looks a little different.
function hash(s: string) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }

export function PoolArt({ seed, lanes = 6, title }: { seed: string; lanes?: number | null; title?: string }) {
  const h = hash(seed), n = Math.max(3, Math.min(10, lanes ?? 6));
  const hue = 198 + (h % 18), light = 46 + (h % 8);
  const W = 640, H = 400, deck = 34, x0 = deck, y0 = deck, pw = W - deck * 2, ph = H - deck * 2, lw = ph / n;
  const id = `p${h.toString(36)}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" role="img" aria-label={title ?? "مسبح"}>
      <defs>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={`hsl(${hue} 78% ${light + 10}%)`} />
          <stop offset="1" stopColor={`hsl(${hue + 8} 82% ${light - 8}%)`} />
        </linearGradient>
        <pattern id={`${id}c`} width="90" height="60" patternUnits="userSpaceOnUse">
          <path d="M0 30 Q22 12 45 30 T90 30" fill="none" stroke="#ffffff" strokeOpacity=".16" strokeWidth="3" />
          <path d="M0 52 Q22 40 45 52 T90 52" fill="none" stroke="#ffffff" strokeOpacity=".09" strokeWidth="2" />
        </pattern>
        <pattern id={`${id}t`} width="17" height="17" patternUnits="userSpaceOnUse">
          <rect width="17" height="17" fill="#eef3f6" /><path d="M17 0V17H0" fill="none" stroke="#d5dfe6" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}t)`} />
      <rect x={x0} y={y0} width={pw} height={ph} rx="6" fill={`url(#${id}w)`} />
      <rect x={x0} y={y0} width={pw} height={ph} rx="6" fill={`url(#${id}c)`} />
      {Array.from({ length: n }, (_, i) => (
        <rect key={`l${i}`} x={x0 + 40} y={y0 + lw * i + lw / 2 - 3} width={pw - 80} height="6" rx="3" fill={`hsl(${hue + 12} 70% 26%)`} fillOpacity=".55" />
      ))}
      {Array.from({ length: n - 1 }, (_, i) => {
        const y = y0 + lw * (i + 1), red = i === 0 || i === n - 2;
        return <line key={`r${i}`} x1={x0} x2={x0 + pw} y1={y} y2={y} stroke={red ? "#e2453a" : "#ffffff"} strokeWidth="5" strokeDasharray="10 7" />;
      })}
      <rect x={x0} y={y0} width={pw} height={ph} rx="6" fill="none" stroke="#ffffff" strokeOpacity=".7" strokeWidth="4" />
    </svg>
  );
}
