import { z } from "zod";
import { STAGES } from "./stages";

/** Case list filters from a query string. Shared by GET /api/cases and the page seeders. */
export const ListQuery = z.object({
  q: z.string().max(100).optional(),
  stage: z.enum(STAGES).optional(),
  reason: z.string().max(64).optional(),
  expert: z.string().max(64).optional(),
});

/** Same rules the API applies: empty values are ignored. */
export function parseListQuery(sp: URLSearchParams) {
  return ListQuery.safeParse(Object.fromEntries([...sp.entries()].filter(([, v]) => v !== "")));
}
