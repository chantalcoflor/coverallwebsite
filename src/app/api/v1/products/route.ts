import { NextResponse, type NextRequest } from "next/server";

import { productAdminInclude, serializeProduct } from "@/lib/admin/catalog";
import { requireApiKey } from "@/lib/api/auth";
import { handleApi } from "@/lib/api/handler";
import { db } from "@/lib/db";

/**
 * GET /api/v1/products?category=latex&active=true — the full catalog with variants (prices)
 * and colors. Scope: catalog:read
 */
export async function GET(req: NextRequest) {
  const auth = await requireApiKey(req, "catalog:read");
  if (!auth.ok) return auth.response;
  return handleApi(async () => {
    const q = req.nextUrl.searchParams;
    const active = q.get("active");
    const rows = await db.product.findMany({
      where: {
        ...(q.get("category") ? { category: { slug: q.get("category") ?? "" } } : {}),
        ...(active === "true" || active === "false" ? { isActive: active === "true" } : {}),
      },
      orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
      include: productAdminInclude,
    });
    return NextResponse.json({ data: rows.map(serializeProduct) });
  });
}
