import { z } from "zod";
import { CaseError } from "@/lib/cases/repo";
import { DbUnavailableError } from "@/lib/db/client";

const STATUS: Record<CaseError["code"], number> = {
  NOT_FOUND: 404, CONFLICT: 409, DUPLICATE: 409, INVALID_TRANSITION: 422, VALIDATION: 400,
};

/** Uniform error shape: { error: human message, code, data? }. Never leaks stack traces or SQL. */
export function handleError(e: unknown, where: string) {
  if (e instanceof CaseError) {
    return Response.json({ error: e.message, code: e.code, data: e.data }, { status: STATUS[e.code] });
  }
  if (e instanceof z.ZodError) {
    return Response.json({ error: e.issues[0]?.message ?? "Invalid request.", code: "VALIDATION" }, { status: 400 });
  }
  const msg = (e as Error)?.message ?? "";
  const dbDown =
    e instanceof DbUnavailableError || /ECONNREFUSED|ENOTFOUND|connect|timeout|terminat/i.test(msg);
  console.error(`[${where}]`, (e as Error)?.name, dbDown ? "(database unavailable)" : "");
  return Response.json(
    {
      error: dbDown
        ? "The case database is unavailable right now. Analysis still works; try saving again shortly."
        : "Something went wrong. Please try again.",
      code: dbDown ? "DB_UNAVAILABLE" : "INTERNAL",
    },
    { status: dbDown ? 503 : 500 },
  );
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new z.ZodError([{ code: "custom", message: "Couldn't read the request.", path: [], input: undefined }]);
  }
}
