import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { getDb, requiresReadOnly } from "@/db/client";
import { assertReadOnly, checkHealth } from "./check";

/**
 * GET /health answers 200 when the site can reach its database and 503 when it cannot. On Vercel it also
 * answers 503 when the connection is not read-only. The post-deployment smoke test and uptime monitors call it
 * (see docs/DEPLOYMENT.md). It is never cached.
 */
export async function GET() {
  // Always run at request time, because a health check from the build would say nothing.
  await connection();
  const report = await checkHealth(async () => {
    const [row] = await getDb().execute<{ read_only: string }>(
      sql`select current_setting('transaction_read_only') as read_only`,
    );
    assertReadOnly(row?.read_only, requiresReadOnly(process.env));
  });
  return Response.json(report, {
    status: report.status === "ok" ? 200 : 503,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
