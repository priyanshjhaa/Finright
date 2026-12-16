import { limitOrRespond } from "@/lib/ratelimit";
import { z } from "zod";
import { handleError, readJson } from "@/lib/api/respond";
import { createCase, listCases } from "@/lib/cases/repo";
import { parseListQuery } from "@/lib/cases/filters";
import { CLAIM_TYPES } from "@/lib/cases/stages";
import { MAX_INPUT_CHARS } from "@/lib/classifier/types";

export const maxDuration = 30;


export async function GET(req: Request) {
  try {
    const parsed = parseListQuery(new URL(req.url).searchParams);
    if (!parsed.success) throw parsed.error;
    const f = parsed.data;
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
