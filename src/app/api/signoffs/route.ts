import { connection } from "next/server";
import { z } from "zod";
import { handleError, readJson } from "@/lib/api/respond";
import { reasonById } from "@/lib/kb";
import { limitOrRespond } from "@/lib/ratelimit";
import { saveSignoff, signoffOverview, withdrawSignoff } from "@/lib/signoff/repo";

const Step = z.object({
  reasonId: z.string().max(64).refine((id) => reasonById.has(id), "Unknown reason."),
  stepIndex: z.number().int().min(0).max(50),
  stepHash: z.string().regex(/^[0-9a-f]{24}$/, "Reload the page and try again."),
  actorId: z.string().min(1, "Pick who you are acting as.").max(64),
});
const Save = Step.extend({
  decision: z.enum(["approved", "flagged"]),
  note: z.string().max(500, "Keep the note under 500 characters.").optional(),
});

const LIMITED = "Too many changes in a short time. Please wait a few minutes and try again.";

export async function GET() {
  await connection();
  try {
    return Response.json(await signoffOverview());
  } catch (e) {
    return handleError(e, "signoffs:list");
  }
}

export async function POST(req: Request) {
  const limited = await limitOrRespond(req, "writes", LIMITED);
  if (limited) return limited;
  try {
    return Response.json(await saveSignoff(Save.parse(await readJson(req))), { status: 201 });
  } catch (e) {
    return handleError(e, "signoffs:save");
  }
}

export async function DELETE(req: Request) {
  const limited = await limitOrRespond(req, "writes", LIMITED);
  if (limited) return limited;
  try {
    return Response.json(await withdrawSignoff(Step.parse(await readJson(req))));
  } catch (e) {
    return handleError(e, "signoffs:withdraw");
  }
}
