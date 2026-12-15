/**
 * Quiet decorative backdrop: soft colour glows only, no shapes or lines.
 * Purely ornamental (aria-hidden), static.
 */
export function Glow({ tone = "paper" }: { tone?: "paper" | "ink" }) {
  if (tone === "ink") {
    return (
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-80 w-[36rem] -translate-x-1/2 rounded-full bg-accent/70 blur-3xl" />
        <div className="absolute -bottom-48 -right-24 h-80 w-80 rounded-full bg-sage/50 blur-3xl" />
      </div>
    );
  }
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-16 -z-10 h-[820px] overflow-hidden">
      <div className="absolute -top-40 right-[-10rem] h-[34rem] w-[34rem] rounded-full bg-glow-blue/90 blur-[100px] sm:right-[2%]" />
      <div className="absolute top-32 right-[24%] h-80 w-80 rounded-full bg-glow-mint/90 blur-[90px]" />
      <div className="absolute top-10 -left-32 h-72 w-72 rounded-full bg-glow-peach/70 blur-[90px]" />
    </div>
  );
}

/** A single soft glow to place inside a relatively positioned section. */
export function SectionGlow({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`pointer-events-none absolute -z-10 rounded-full blur-[110px] ${className}`} />;
}
