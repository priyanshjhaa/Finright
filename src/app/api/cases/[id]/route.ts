import { limitOrRespond } from "@/lib/ratelimit";
import { z } from "zod";
import { handleError, readJson } from "@/lib/api/respond";
import { getCase, updateCase } from "@/lib/cases/repo";

export async function GET(_req: Request, ctx: RouteContext<"/api/cases/[id]">) {
  try {
    const { id } = await ctx.params;
    return Response.json(await getCase(id));
  } catch (e) {
    return handleError(e, "cases:get");
  }
}

const PatchBody = z
  .object({
    expectedVersion: z.number().int().positive(),
    actorId: z.string().min(1, "Pick who you are acting as.").max(64),
    notes: z.string().max(5000, "Notes are limited to 5,000 characters.").optional(),
    assignedExpertId: z.string().max(64).nullable().optional(),
  })
  .refine((b) => b.notes !== undefined || b.assignedExpertId !== undefined, "Nothing to update.");

export async function PATCH(req: Request, ctx: RouteContext<"/api/cases/[id]">) {
  const limited = await limitOrRespond(req, "writes", "Too many changes in a short time. Please wait a few minutes and try again.");
  if (limited) return limited;
  try {
    const { id } = await ctx.params;
    const body = PatchBody.parse(await readJson(req));
    return Response.json(await updateCase(id, body));
  } catch (e) {
    return handleError(e, "cases:update");
  }
}
