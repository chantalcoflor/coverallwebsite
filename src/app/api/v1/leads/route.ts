import { NextResponse, type NextRequest } from "next/server";

import { requireApiKey } from "@/lib/api/auth";
import { csvEnum, handleApi, listParams } from "@/lib/api/handler";
import { leadInclude, serializeLead } from "@/lib/crm/serialize";
import { db } from "@/lib/db";

const TYPES = ["SITE_INSPECTION", "QUOTATION", "DEALER_APPLICATION", "CONTACT"] as const;
const STATUSES = ["NEW", "CONTACTED", "WON", "LOST"] as const;

/**
 * GET /api/v1/leads?type=QUOTATION&status=NEW&updatedSince=…&limit=50&cursor=<id>
 * Newest first. Scope: leads:read
 */
export async function GET(req: NextRequest) {
  const auth = await requireApiKey(req, "leads:read");
  if (!auth.ok) return auth.response;
  return handleApi(async () => {
    const q = req.nextUrl.searchParams;
    const { limit, cursor, updatedSince } = listParams(q);
    const type = csvEnum(q.get("type"), TYPES, "type");
    const status = csvEnum(q.get("status"), STATUSES, "status");
    const rows = await db.lead.findMany({
      where: {
        ...(type ? { type: { in: type } } : {}),
        ...(status ? { status: { in: status } } : {}),
        ...(updatedSince ? { updatedAt: { gte: updatedSince } } : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: leadInclude,
    });
    const page = rows.slice(0, limit);
    return NextResponse.json({
      data: page.map(serializeLead),
      nextCursor: rows.length > limit ? (page.at(-1)?.id ?? null) : null,
    });
  });
}
