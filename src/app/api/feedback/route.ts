import { connection } from "next/server";
import { z } from "zod";
import { handleError, readJson } from "@/lib/api/respond";
import { MAX_INPUT_CHARS } from "@/lib/classifier/types";
import { feedbackOverview, saveFeedback } from "@/lib/feedback/repo";
import { reasonById } from "@/lib/kb";
import { limitOrRespond } from "@/lib/ratelimit";

const ReasonId = z.string().max(64).refine((id) => reasonById.has(id), "Unknown reason.");

const Body = z.object({
  remarkText: z.string().trim().min(1, "Nothing to give feedback on.").max(MAX_INPUT_CHARS),
  predictedStatus: z.enum(["identified", "needs_review", "no_reason_found"]),
  method: z.enum(["rules", "rules+ai"]),
  predicted: z
    .array(z.object({ id: ReasonId, confidence: z.enum(["high", "medium", "low"]), source: z.enum(["rules", "ai"]) }))
    .max(8),
  correctReasonIds: z.array(ReasonId).max(8),
  note: z.string().max(500, "Keep the note under 500 characters.").optional(),
  actorId: z.string().min(1, "Pick who you are acting as.").max(64),
});

export async function GET(req: Request) {
  await connection();
  try {
    const onlyCorrections = new URL(req.url).searchParams.get("corrections") === "1";
    return Response.json(await feedbackOverview({ onlyCorrections }));
  } catch (e) {
    return handleError(e, "feedback:list");
  }
}

export async function POST(req: Request) {
  const limited = await limitOrRespond(req, "writes", "Too many changes in a short time. Please wait a few minutes and try again.");
  if (limited) return limited;
  try {
    const body = Body.parse(await readJson(req));
    return Response.json(await saveFeedback(body), { status: 201 });
  } catch (e) {
    return handleError(e, "feedback:save");
  }
}
