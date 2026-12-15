/**
 * Quiet decorative backdrop: a fan of thin, flowing curves that fade out at the edges.
 * Purely ornamental (aria-hidden), no animation.
 */
const COUNT = 22;

function paths() {
  const out: string[] = [];
  for (let i = 0; i < COUNT; i++) {
    const t = i / (COUNT - 1);
    const y0 = 120 + t * 480; // start on the left edge, spread down
    const y3 = 20 + t * 260; // end on the right edge, tighter fan
    const c1y = y0 - 320 + t * 90; // first bend rises…
    const c2y = y3 + 300 - t * 80; // …second bend dips: a soft S-wave
    out.push(`M -40 ${y0.toFixed(1)} C 240 ${c1y.toFixed(1)}, 540 ${c2y.toFixed(1)}, 840 ${y3.toFixed(1)}`);
  }
  return out;
}
const PATHS = paths();

export function FlowLines({
  className = "",
  tone = "accent",
}: {
  className?: string;
  tone?: "accent" | "light";
}) {
  const id = `fade-${tone}`;
  return (
    <svg
      aria-hidden
      viewBox="0 0 800 600"
      preserveAspectRatio="xMidYMid slice"
      className={`pointer-events-none select-none ${tone === "light" ? "text-paper" : "text-accent"} ${className}`}
    >
      <defs>
        <radialGradient id={id} cx="82%" cy="22%" r="62%">
          <stop offset="0%" stopColor="#fff" stopOpacity="1" />
          <stop offset="55%" stopColor="#fff" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id={`${id}-mask`}>
          <rect width="800" height="600" fill={`url(#${id})`} />
        </mask>
      </defs>
      <g mask={`url(#${id}-mask)`} fill="none" stroke="currentColor" strokeWidth="1.1" vectorEffect="non-scaling-stroke">
        {PATHS.map((d, i) => (
          <path key={i} d={d} strokeOpacity={tone === "light" ? 0.16 : 0.3} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
    </svg>
  );
}
