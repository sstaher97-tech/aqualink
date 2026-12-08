// The hero's one moving element: lane ropes floating and light drifting over the water.
export function HeroPool() {
  const lanes = 8, W = 1600, H = 720;
  return (
    <div className="hero-pool" aria-hidden="true">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="hw" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#0b3d66" /><stop offset=".55" stopColor="#0a2a4a" /><stop offset="1" stopColor="#071d36" />
          </linearGradient>
          <pattern id="hc" width="220" height="120" patternUnits="userSpaceOnUse">
            <path d="M0 60 Q55 26 110 60 T220 60" fill="none" stroke="#7cc4ff" strokeOpacity=".10" strokeWidth="5" />
            <path d="M0 104 Q55 84 110 104 T220 104" fill="none" stroke="#7cc4ff" strokeOpacity=".06" strokeWidth="3" />
          </pattern>
          <linearGradient id="fade" x1="1" y1="0" x2="0" y2="0">
            <stop offset="0" stopColor="#0a2a4a" stopOpacity=".92" /><stop offset=".55" stopColor="#0a2a4a" stopOpacity=".55" /><stop offset="1" stopColor="#0a2a4a" stopOpacity=".1" />
          </linearGradient>
        </defs>
        <rect width={W} height={H} fill="url(#hw)" />
        <g className="caustic"><rect x="0" y="0" width={W + 240} height={H} fill="url(#hc)" /></g>
        {Array.from({ length: lanes }, (_, i) => (
          <rect key={`m${i}`} x="120" y={(H / lanes) * i + H / lanes / 2 - 5} width={W - 240} height="10" rx="5" fill="#04162b" fillOpacity=".55" />
        ))}
        {Array.from({ length: lanes - 1 }, (_, i) => {
          const y = (H / lanes) * (i + 1), red = i % 3 === 0;
          return (
            <g key={`r${i}`} className="lane-rope">
              <line x1="0" x2={W} y1={y} y2={y} stroke={red ? "#e2453a" : "#e9f4ff"} strokeOpacity={red ? 0.85 : 0.7} strokeWidth="9" strokeDasharray="16 10" />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
