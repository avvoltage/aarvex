import { db } from "@/lib/db";
import { fail, ok } from "@/lib/api";

export const dynamic = "force-dynamic";

// For uptime monitors: answers 200 only when the app can reach its database. Reveals nothing else.
export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return ok({ status: "ready" });
  } catch {
    return fail("NOT_READY", "Database unreachable.", 503);
  }
}
