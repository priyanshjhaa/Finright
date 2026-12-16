import { limitOrRespond } from "@/lib/ratelimit";
import { z } from "zod";
import { handleError, readJson } from "@/lib/api/respond";
import { createCase, listCases } from "@/lib/cases/repo";
import { CLAIM_TYPES, STAGES } from "@/lib/cases/stages";
import { MAX_INPUT_CHARS } from "@/lib/classifier/types";

export const maxDuration = 30;

const ListQuery = z.object({
  q: z.string().max(100).optional(),
  stage: z.enum(STAGES).optional(),
  reason: z.string().max(64).optional(),
  expert: z.string().max(64).optional(),
});

export async function GET(req: Request) {
  try {
    const sp = Object.fromEntries(
      [...new URL(req.url).searchParams.entries()].filter(([, v]) => v !== ""),
    );
    const f = ListQuery.parse(sp);
    return Response.json({ cases: await listCases(f) });
  } catch (e) {
    return handleError(e, "cases:list");
  }
}

const CreateBody = z.object({
  memberName: z.string().trim().min(2, "Enter the member's name.").max(120),
  uan: z.string().trim().max(20),
  claimType: z.enum(CLAIM_TYPES, { message: "Pick a claim type." }),
  rejectionText: z.string().max(MAX_INPUT_CHARS, "Rejection text is over 10,000 characters."),
  assignedExpertId: z.string().max(64).nullable().optional(),
  actorId: z.string().min(1, "Pick who you are acting as.").max(64),
  confirmDuplicate: z.boolean().optional(),
});

export async function POST(req: Request) {
  const limited = await limitOrRespond(req, "writes", "Too many changes in a short time. Please wait a few minutes and try again.");
  if (limited) return limited;
  try {
    const body = CreateBody.parse(await readJson(req));
    const created = await createCase(body);
    return Response.json(created, { status: 201 });
  } catch (e) {
    return handleError(e, "cases:create");
  }
}
