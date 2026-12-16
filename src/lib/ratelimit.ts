import { createHmac } from "node:crypto";
import { sql } from "drizzle-orm";
import { db, schema } from "@/lib/db/client";

/**
 * Fixed-window rate limits stored in Postgres, so they hold across serverless instances.
 * Fails OPEN: if the database is unreachable, requests are allowed (decoding must keep working).
 */
export const LIMITS = {
  /** Decoder requests per visitor. */
  classify: { limit: 30, windowSec: 60 },
  /** AI fallback calls per visitor (each one uses the LLM quota). */
  ai: { limit: 20, windowSec: 3600 },
  /** AI fallback calls for the whole site, to protect the provider's daily quota. */
  aiGlobal: { limit: 500, windowSec: 86_400 },
  /** Case creates, edits and stage moves per visitor. */
  writes: { limit: 40, windowSec: 600 },
} as const;

export type Bucket = keyof typeof LIMITS;

export interface LimitResult {
  ok: boolean;
  /** Seconds until the current window ends. */
  retryAfter: number;
}

/** Visitor id: a keyed hash of the IP address, so raw IPs are never stored. */
export function clientId(req: Request): string {
  const ip =
    req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const secret = process.env.UAN_HASH_SECRET || "dev-only-uan-secret";
  return createHmac("sha256", `ratelimit:${secret}`).update(ip).digest("hex").slice(0, 24);
}

/** Records one hit for `bucket` (per `id`, or site-wide when id is omitted) and says whether it's within the limit. */
export async function hit(bucket: Bucket, id = "global", now = Date.now()): Promise<LimitResult> {
  const { limit, windowSec } = LIMITS[bucket];
  const windowMs = windowSec * 1000;
  const start = Math.floor(now / windowMs) * windowMs;
  const retryAfter = Math.max(1, Math.ceil((start + windowMs - now) / 1000));
  try {
    const t = schema.rateLimits;
    const [row] = await db()
      .insert(t)
      .values({ key: `${bucket}:${id}`, windowStart: new Date(start), count: 1 })
      .onConflictDoUpdate({ target: [t.key, t.windowStart], set: { count: sql`${t.count} + 1` } })
      .returning({ count: t.count });
    return { ok: row.count <= limit, retryAfter };
  } catch (e) {
    console.warn("[ratelimit] unavailable, allowing request", (e as Error).name);
    return { ok: true, retryAfter: 0 };
  }
}

/** For API routes: returns a 429 response when over the limit, otherwise null. */
export async function limitOrRespond(req: Request, bucket: Bucket, message: string): Promise<Response | null> {
  const r = await hit(bucket, clientId(req));
  if (r.ok) return null;
  return Response.json(
    { error: message, code: "RATE_LIMITED", retryAfter: r.retryAfter },
    { status: 429, headers: { "retry-after": String(r.retryAfter) } },
  );
}

/** Deletes counters older than two days (the longest window is one day). */
export async function pruneRateLimits() {
  await db().execute(sql`delete from ${schema.rateLimits} where ${schema.rateLimits.windowStart} < now() - interval '2 days'`);
}
