import { timingSafeEqual } from "node:crypto";
import { connection } from "next/server";
import { seedDemo } from "@/lib/demo/seed";
import { pruneRateLimits } from "@/lib/ratelimit";

export const maxDuration = 60;

function authorized(req: Request, secret: string): boolean {
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  const want = Buffer.from(`Bearer ${secret}`);
  return got.length === want.length && timingSafeEqual(got, want);
}

/**
 * Nightly demo reset (Vercel Cron, see vercel.json). Wipes ALL cases and restores the fake seed data.
 * Safety: does nothing unless DEMO_MODE=true, and only with the CRON_SECRET bearer token Vercel sends.
 */
export async function GET(req: Request) {
  await connection();
  if (process.env.DEMO_MODE !== "true") return Response.json({ error: "Not found" }, { status: 404 });
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "CRON_SECRET is not set." }, { status: 503 });
  if (!authorized(req, secret)) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const r = await seedDemo({ reset: true });
    await pruneRateLimits();
    console.info("[cron:reset-demo]", JSON.stringify(r));
    return Response.json({ ok: true, ...r });
  } catch (e) {
    console.error("[cron:reset-demo] failed", (e as Error).name);
    return Response.json({ error: "Reset failed." }, { status: 500 });
  }
}
