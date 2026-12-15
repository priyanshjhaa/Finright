import { connection } from "next/server";
import { handleError } from "@/lib/api/respond";
import { listExperts } from "@/lib/cases/repo";

export async function GET() {
  await connection();
  try {
    return Response.json({ experts: await listExperts() });
  } catch (e) {
    return handleError(e, "experts");
  }
}
