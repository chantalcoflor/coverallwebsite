import { NextResponse, type NextRequest } from "next/server";

import { productAdminInclude, refreshCatalog, serializeProduct } from "@/lib/admin/catalog";
import { colorUpsertSchema } from "@/lib/admin/schemas";
import { apiError, readJson, requireApiKey } from "@/lib/api/auth";
import { handleApi } from "@/lib/api/handler";
import { db } from "@/lib/db";

/**
 * POST /api/v1/products/{slug}/colors { name, hex, isActive?, sortOrder? }
 * Adds a factory color, or updates it if the name exists (set isActive=false to hide it).
 * Scope: catalog:write
 */
export async function POST(req: NextRequest, ctx: RouteContext<"/api/v1/products/[slug]/colors">) {
  const auth = await requireApiKey(req, "catalog:write");
  if (!auth.ok) return auth.response;
  const { slug } = await ctx.params;
  return handleApi(async () => {
    const parsed = colorUpsertSchema.safeParse(await readJson(req));
    if (!parsed.success) {
      return apiError(
        400,
        "bad_request",
        "Invalid body.",
        parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      );
    }
    const product = await db.product.findUnique({
      where: { slug },
      select: { id: true, hasColorSwatches: true },
    });
    if (!product) return apiError(404, "not_found", `Product ${slug} not found.`);
    if (!product.hasColorSwatches) {
      return apiError(422, "invalid", "This product has no color options.");
    }
    const { name, hex, isActive, sortOrder, priceCentavos } = parsed.data;
    await db.productColor.upsert({
      where: { productId_name: { productId: product.id, name } },
      create: {
        productId: product.id,
        name,
        hex: hex.toUpperCase(),
        priceCentavos: priceCentavos ?? null,
        isActive,
        sortOrder: sortOrder ?? 999,
      },
      update: {
        hex: hex.toUpperCase(),
        isActive,
        ...(sortOrder !== undefined ? { sortOrder } : {}),
        ...(priceCentavos !== undefined ? { priceCentavos } : {}),
      },
    });
    refreshCatalog(slug);
    const p = await db.product.findUniqueOrThrow({ where: { slug }, include: productAdminInclude });
    return NextResponse.json({ data: serializeProduct(p) });
  });
}
