import { NextResponse, type NextRequest } from "next/server";

import { requireApiKey } from "@/lib/api/auth";
import { handleApi } from "@/lib/api/handler";
import { db } from "@/lib/db";

/** GET /api/v1/delivery-zones — all zones incl. inactive. Scope: settings:read */
export async function GET(req: NextRequest) {
  const auth = await requireApiKey(req, "settings:read");
  if (!auth.ok) return auth.response;
  return handleApi(async () => {
    const zones = await db.deliveryZone.findMany({ orderBy: { sortOrder: "asc" } });
    return NextResponse.json({
      data: zones.map((z) => ({
        code: z.code,
        name: z.name,
        feeCentavos: z.feeCentavos,
        codAllowed: z.codAllowed,
        isActive: z.isActive,
        regionCodes: z.regionCodes,
        provinceCodes: z.provinceCodes,
      })),
    });
  });
}
