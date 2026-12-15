import { connection } from "next/server";
import { handleError } from "@/lib/api/respond";
import { dashboardStats } from "@/lib/cases/repo";

export async function GET() {
  await connection();
  try {
    return Response.json(await dashboardStats());
  } catch (e) {
    return handleError(e, "dashboard");
  }
}
