import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { apiError, readJson, requireApiKey } from "@/lib/api/auth";
import { handleApi } from "@/lib/api/handler";
import { processCrmQueue } from "@/lib/crm/outbox";
import { db } from "@/lib/db";
import { processEmailQueue } from "@/lib/email/queue";

/**
 * GET /api/v1/ops/outbox?status=FAILED — counts plus the 50 most recent problem rows of the
 * email and CRM outboxes. Scope: ops
 */
export async function GET(req: NextRequest) {
  const auth = await requireApiKey(req, "ops");
  if (!auth.ok) return auth.response;
  return handleApi(async () => {
    const status = req.nextUrl.searchParams.get("status") === "PENDING" ? "PENDING" : "FAILED";
    const [emailCounts, crmCounts, emails, crm] = await Promise.all([
      db.emailLog.groupBy({ by: ["status"], _count: true }),
      db.crmEvent.groupBy({ by: ["status"], _count: true }),
      db.emailLog.findMany({
        where: { status },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          id: true,
          template: true,
          to: true,
          subject: true,
          attempts: true,
          lastError: true,
          createdAt: true,
        },
      }),
      db.crmEvent.findMany({
        where: { status },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          id: true,
          event: true,
          attempts: true,
          responseCode: true,
          lastError: true,
          createdAt: true,
        },
      }),
    ]);
    const counts = (rows: { status: string; _count: number }[]) =>
      Object.fromEntries(rows.map((r) => [r.status, r._count]));
    return NextResponse.json({
      data: {
        email: { counts: counts(emailCounts), [status.toLowerCase()]: emails },
        crm: { counts: counts(crmCounts), [status.toLowerCase()]: crm },
      },
    });
  });
}

const retryBody = z
  .object({
    type: z.enum(["email", "crm"]),
    /** Specific ids; omit to retry every FAILED row of that type */
    ids: z.array(z.string().min(1)).max(500).optional(),
  })
  .strict();

/** POST /api/v1/ops/outbox { type: "email"|"crm", ids? } — re-queues FAILED rows and sends now. */
export async function POST(req: NextRequest) {
  const auth = await requireApiKey(req, "ops");
  if (!auth.ok) return auth.response;
  return handleApi(async () => {
    const parsed = retryBody.safeParse(await readJson(req));
    if (!parsed.success) return apiError(400, "bad_request", "Body must be { type, ids? }.");
    const { type, ids } = parsed.data;
    const where = { status: "FAILED" as const, ...(ids ? { id: { in: ids } } : {}) };
    const data = { status: "PENDING" as const, attempts: 0, nextAttemptAt: new Date() };
    const requeued =
      type === "email"
        ? (await db.emailLog.updateMany({ where, data })).count
        : (await db.crmEvent.updateMany({ where, data })).count;
    const run = type === "email" ? await processEmailQueue(50) : await processCrmQueue(50);
    return NextResponse.json({ data: { requeued, run } });
  });
}
