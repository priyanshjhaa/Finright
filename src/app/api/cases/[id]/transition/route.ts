import { limitOrRespond } from "@/lib/ratelimit";
import { z } from "zod";
import { handleError, readJson } from "@/lib/api/respond";
import { transitionCase } from "@/lib/cases/repo";
import { STAGES } from "@/lib/cases/stages";

const Body = z.object({
  to: z.enum(STAGES),
  note: z.string().max(1000).nullable().optional(),
  expectedVersion: z.number().int().positive(),
  actorId: z.string().min(1, "Pick who you are acting as.").max(64),
});

export async function POST(req: Request, ctx: RouteContext<"/api/cases/[id]/transition">) {
  const limited = await limitOrRespond(req, "writes", "Too many changes in a short time. Please wait a few minutes and try again.");
  if (limited) return limited;
  try {
    const { id } = await ctx.params;
    const body = Body.parse(await readJson(req));
    return Response.json(await transitionCase(id, body));
  } catch (e) {
    return handleError(e, "cases:transition");
  }
}
