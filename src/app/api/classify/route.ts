import { z } from "zod";
import { classify } from "@/lib/classifier";
import { clientId, hit, limitOrRespond } from "@/lib/ratelimit";

export const maxDuration = 30;

// Hard cap on request size well above the UI limit, so oversize input gets a friendly TOO_LONG, not a crash.
const Body = z.object({ text: z.string().max(200_000) });

export async function POST(req: Request) {
  const started = Date.now();
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Couldn't read the request. Please try again." }, { status: 400 });
  }
  const parsed = Body.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Send the rejection text as plain text (up to 10,000 characters)." }, { status: 400 });
  }
  const limited = await limitOrRespond(req, "classify", "You're decoding very quickly. Please wait a minute and try again.");
  if (limited) return limited;
  try {
    const visitor = clientId(req);
    const result = await classify(parsed.data.text, {
      // Each AI call uses the provider quota: limit per visitor and site-wide.
      allowAi: async () => (await hit("ai", visitor)).ok && (await hit("aiGlobal")).ok,
    });
    // Metadata only: never log the pasted text, even masked.
    console.info("[classify]", JSON.stringify({
      ms: Date.now() - started, status: result.status, reasons: result.reasons.map((r) => r.id),
      ai: result.ai.status, aiDetail: result.ai.detail, injection: result.flags.injectionSuspected, chars: result.stats.inputChars,
    }));
    return Response.json(result);
  } catch (e) {
    console.error("[classify] unexpected", (e as Error).name);
    return Response.json({ error: "Something went wrong while analysing. Please try again." }, { status: 500 });
  }
}
