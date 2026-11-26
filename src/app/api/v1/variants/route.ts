import { NextResponse, type NextRequest } from "next/server";

import { refreshCatalog } from "@/lib/admin/catalog";
import { variantBulkSchema } from "@/lib/admin/schemas";
import { apiError, readJson, requireApiKey } from "@/lib/api/auth";
import { handleApi } from "@/lib/api/handler";
import { db } from "@/lib/db";
import { ApiProblem } from "@/lib/orders/admin";

/**
 * PATCH /api/v1/variants — bulk price/availability update (e.g. a new price list).
 * Body: [{ "sku": "C-RP100-WHT", "priceCentavos": 78000 }, …] (max 500).
 * All-or-nothing: an unknown sku rejects the whole batch. Scope: catalog:write
 */
export async function PATCH(req: NextRequest) {
  const auth = await requireApiKey(req, "catalog:write");
  if (!auth.ok) return auth.response;
  return handleApi(async () => {
    const parsed = variantBulkSchema.safeParse(await readJson(req));
    if (!parsed.success) {
      return apiError(
        400,
        "bad_request",
        "Invalid body.",
        parsed.error.issues
          .slice(0, 20)
          .map((i) => ({ path: i.path.join("."), message: i.message })),
      );
    }
    const rows = parsed.data;
    const updated = await db.$transaction(async (tx) => {
      const found = await tx.productVariant.findMany({
        where: { sku: { in: rows.map((r) => r.sku) } },
        select: { sku: true },
      });
      const known = new Set(found.map((f) => f.sku));
      const unknown = rows.filter((r) => !known.has(r.sku)).map((r) => r.sku);
      if (unknown.length)
        throw new ApiProblem(422, "invalid", `Unknown sku: ${unknown.slice(0, 20).join(", ")}`);
      for (const { sku, ...data } of rows) {
        await tx.productVariant.update({ where: { sku }, data });
      }
      return rows.length;
    });
    refreshCatalog();
    return NextResponse.json({ data: { updated } });
  });
}
