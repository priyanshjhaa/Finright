/**
 * Cache keys shared by the browser (queries.ts) and the server seeders (components/seed),
 * so data the server sends with a page lands in exactly the entry the page reads.
 * No "use client" here: server components must be able to call these.
 */
export const keys = {
  cases: (qs: string) => ["cases", qs] as const,
  case: (id: string) => ["case", id] as const,
  dashboard: () => ["dashboard"] as const,
  feedback: (onlyCorrections: boolean) => ["feedback", onlyCorrections] as const,
  signoffs: () => ["signoffs"] as const,
  experts: () => ["experts"] as const,
};

/** The board ignores the stage filter, so its key drops it. Used by the board and its seeder. */
export function boardQs(qs: string) {
  const p = new URLSearchParams(qs);
  p.delete("stage");
  return p.toString();
}
