import { NextResponse, type NextRequest } from "next/server";

import { refreshCatalog } from "@/lib/admin/catalog";
import { variantPatchSchema } from "@/lib/admin/schemas";
import { apiError, readJson, requireApiKey } from "@/lib/api/auth";
import { handleApi } from "@/lib/api/handler";
import { db } from "@/lib/db";

/**
 * PATCH /api/v1/variants/{sku} { priceCentavos?, dealerPriceCentavos?, isAvailable? }
 * priceCentavos null = Request a Quote. Scope: catalog:write
 */
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/v1/variants/[sku]">) {
  const auth = await requireApiKey(req, "catalog:write");
  if (!auth.ok) return auth.response;
  const { sku } = await ctx.params;
  return handleApi(async () => {
    const parsed = variantPatchSchema.safeParse(await readJson(req));
    if (!parsed.success) {
      return apiError(
        400,
        "bad_request",
        "Invalid body.",
        parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      );
    }
    const v = await db.productVariant.findUnique({
      where: { sku },
      select: { id: true, product: { select: { slug: true } } },
    });
    if (!v) return apiError(404, "not_found", `Variant ${sku} not found.`);
    const updated = await db.productVariant.update({ where: { sku }, data: parsed.data });
    refreshCatalog(v.product.slug);
    return NextResponse.json({
      data: {
        sku: updated.sku,
        kind: updated.kind,
        name: updated.name,
        priceCentavos: updated.priceCentavos,
        dealerPriceCentavos: updated.dealerPriceCentavos,
        isAvailable: updated.isAvailable,
      },
    });
  });
}
