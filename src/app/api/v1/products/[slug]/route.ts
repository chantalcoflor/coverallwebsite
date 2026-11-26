import { NextResponse, type NextRequest } from "next/server";

import { productAdminInclude, refreshCatalog, serializeProduct } from "@/lib/admin/catalog";
import { productPatchSchema } from "@/lib/admin/schemas";
import { apiError, readJson, requireApiKey } from "@/lib/api/auth";
import { handleApi } from "@/lib/api/handler";
import { db } from "@/lib/db";

/** GET /api/v1/products/{slug} — scope catalog:read */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/v1/products/[slug]">) {
  const auth = await requireApiKey(req, "catalog:read");
  if (!auth.ok) return auth.response;
  const { slug } = await ctx.params;
  return handleApi(async () => {
    const p = await db.product.findUnique({ where: { slug }, include: productAdminInclude });
    if (!p) return apiError(404, "not_found", `Product ${slug} not found.`);
    return NextResponse.json({ data: serializeProduct(p) });
  });
}

/**
 * PATCH /api/v1/products/{slug} — show/hide, availability, featured, quote-only, copy,
 * coverage rate, SDS link, SEO. Scope: catalog:write
 */
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/v1/products/[slug]">) {
  const auth = await requireApiKey(req, "catalog:write");
  if (!auth.ok) return auth.response;
  const { slug } = await ctx.params;
  return handleApi(async () => {
    const parsed = productPatchSchema.safeParse(await readJson(req));
    if (!parsed.success) {
      return apiError(
        400,
        "bad_request",
        "Invalid body.",
        parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      );
    }
    const exists = await db.product.findUnique({ where: { slug }, select: { id: true } });
    if (!exists) return apiError(404, "not_found", `Product ${slug} not found.`);
    const p = await db.product.update({
      where: { slug },
      data: parsed.data,
      include: productAdminInclude,
    });
    refreshCatalog(slug);
    return NextResponse.json({ data: serializeProduct(p) });
  });
}
