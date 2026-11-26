import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

import { zonePatchSchema } from "@/lib/admin/schemas";
import { apiError, readJson, requireApiKey } from "@/lib/api/auth";
import { handleApi } from "@/lib/api/handler";
import { db } from "@/lib/db";

/**
 * PATCH /api/v1/delivery-zones/{code} { name?, feeCentavos? (null = quoted), codAllowed?,
 * isActive?, regionCodes?, provinceCodes? } — 10-digit PSGC codes. Scope: settings:write
 */
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/v1/delivery-zones/[code]">) {
  const auth = await requireApiKey(req, "settings:write");
  if (!auth.ok) return auth.response;
  const { code } = await ctx.params;
  return handleApi(async () => {
    const parsed = zonePatchSchema.safeParse(await readJson(req));
    if (!parsed.success) {
      return apiError(
        400,
        "bad_request",
        "Invalid body.",
        parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      );
    }
    const exists = await db.deliveryZone.findUnique({ where: { code }, select: { id: true } });
    if (!exists) return apiError(404, "not_found", `Zone ${code} not found.`);
    const z = await db.deliveryZone.update({ where: { code }, data: parsed.data });
    revalidateTag("zones", { expire: 0 });
    return NextResponse.json({
      data: {
        code: z.code,
        name: z.name,
        feeCentavos: z.feeCentavos,
        codAllowed: z.codAllowed,
        isActive: z.isActive,
        regionCodes: z.regionCodes,
        provinceCodes: z.provinceCodes,
      },
    });
  });
}
