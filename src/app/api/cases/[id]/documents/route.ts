import { z } from "zod";
import { handleError, readJson } from "@/lib/api/respond";
import { DOC_STATUSES } from "@/lib/cases/documents";
import { updateDocument } from "@/lib/cases/repo";
import { limitOrRespond } from "@/lib/ratelimit";

const actorId = z.string().min(1, "Pick who you are acting as.").max(64);
const key = z.string().min(1).max(120);

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("set"), key, status: z.enum(DOC_STATUSES), actorId }),
  z.object({ action: z.literal("add"), name: z.string().trim().min(2, "Name the document.").max(120, "Keep the name under 120 characters."), actorId }),
  z.object({ action: z.literal("remove"), key, actorId }),
]);

/** Change one item on a case's document checklist. Returns the updated case. */
export async function POST(req: Request, ctx: RouteContext<"/api/cases/[id]/documents">) {
  const limited = await limitOrRespond(req, "writes", "Too many changes in a short time. Please wait a few minutes and try again.");
  if (limited) return limited;
  try {
    const { id } = await ctx.params;
    return Response.json(await updateDocument(id, Body.parse(await readJson(req))));
  } catch (e) {
    return handleError(e, "cases:documents");
  }
}
