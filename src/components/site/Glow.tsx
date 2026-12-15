/**
 * Quiet decorative backdrop: two soft colour glows and one faint ring.
 * Purely ornamental (aria-hidden), static.
 */
export function Glow({ tone = "paper" }: { tone?: "paper" | "ink" }) {
  if (tone === "ink") {
    return (
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-80 w-[36rem] -translate-x-1/2 rounded-full bg-accent/60 blur-3xl" />
        <div className="absolute -bottom-48 -right-24 h-80 w-80 rounded-full bg-sage/40 blur-3xl" />
        <div className="absolute -top-56 -left-40 h-[28rem] w-[28rem] rounded-full border border-paper/10" />
      </div>
    );
  }
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[680px] overflow-hidden">
      <div className="absolute -top-32 right-[-8rem] h-[30rem] w-[30rem] rounded-full bg-accent/15 blur-3xl sm:right-[4%]" />
      <div className="absolute top-40 right-[22%] h-72 w-72 rounded-full bg-sage/12 blur-3xl" />
      <div className="absolute hidden sm:block -top-72 -right-56 h-[40rem] w-[40rem] rounded-full border border-accent/20 sm:-right-40" />
      <div className="absolute hidden sm:block -top-60 -right-44 h-[34rem] w-[34rem] rounded-full border border-accent/10 sm:-right-28" />
      <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-paper" />
    </div>
  );
}
