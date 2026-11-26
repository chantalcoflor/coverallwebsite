import { NextResponse, type NextRequest } from "next/server";

import { requireApiKey } from "@/lib/api/auth";
import { csvEnum, handleApi, listParams } from "@/lib/api/handler";
import { orderInclude, serializeOrder } from "@/lib/crm/serialize";
import { db } from "@/lib/db";

const STATUSES = [
  "PENDING_PAYMENT",
  "PAID",
  "CONFIRMED",
  "PROCESSING",
  "READY_FOR_PICKUP",
  "OUT_FOR_DELIVERY",
  "COMPLETED",
  "CANCELLED",
  "REFUNDED",
] as const;
const PAYMENT_STATUSES = ["UNPAID", "AWAITING_VERIFICATION", "PAID", "FAILED", "REFUNDED"] as const;

/**
 * GET /api/v1/orders?status=PAID,CONFIRMED&paymentStatus=AWAITING_VERIFICATION
 *                   &updatedSince=2026-11-01T00:00:00Z&limit=50&cursor=<id>
 * Newest first. Scope: orders:read
 */
export async function GET(req: NextRequest) {
  const auth = await requireApiKey(req, "orders:read");
  if (!auth.ok) return auth.response;
  return handleApi(async () => {
    const q = req.nextUrl.searchParams;
    const { limit, cursor, updatedSince } = listParams(q);
    const status = csvEnum(q.get("status"), STATUSES, "status");
    const paymentStatus = csvEnum(q.get("paymentStatus"), PAYMENT_STATUSES, "paymentStatus");
    const rows = await db.order.findMany({
      where: {
        ...(status ? { status: { in: status } } : {}),
        ...(paymentStatus ? { paymentStatus: { in: paymentStatus } } : {}),
        ...(updatedSince ? { updatedAt: { gte: updatedSince } } : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: orderInclude,
    });
    const page = rows.slice(0, limit);
    return NextResponse.json({
      data: page.map(serializeOrder),
      nextCursor: rows.length > limit ? (page.at(-1)?.id ?? null) : null,
    });
  });
}
