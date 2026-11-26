import { NextResponse, type NextRequest } from "next/server";

import { apiError, readJson, requireApiKey } from "@/lib/api/auth";
import { handleApi } from "@/lib/api/handler";
import { orderInclude, serializeOrder } from "@/lib/crm/serialize";
import { db } from "@/lib/db";
import { orderPatchSchema, updateOrderFromApi } from "@/lib/orders/admin";

/** GET /api/v1/orders/CPPMI-20261127-0001 — scope orders:read */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/v1/orders/[orderNumber]">) {
  const auth = await requireApiKey(req, "orders:read");
  if (!auth.ok) return auth.response;
  const { orderNumber } = await ctx.params;
  return handleApi(async () => {
    const order = await db.order.findUnique({ where: { orderNumber }, include: orderInclude });
    if (!order) return apiError(404, "not_found", `Order ${orderNumber} not found.`);
    return NextResponse.json({ data: serializeOrder(order) });
  });
}

/**
 * PATCH /api/v1/orders/CPPMI-20261127-0001 — scope orders:write
 * Body: { status?, paymentStatus?: "PAID"|"REFUNDED"|"FAILED", deliveryFeeCentavos?,
 *         adminNotes?, note?, notifyCustomer?: boolean (default true) }
 */
export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/v1/orders/[orderNumber]">) {
  const auth = await requireApiKey(req, "orders:write");
  if (!auth.ok) return auth.response;
  const { orderNumber } = await ctx.params;
  return handleApi(async () => {
    const parsed = orderPatchSchema.safeParse(await readJson(req));
    if (!parsed.success) {
      return apiError(
        400,
        "bad_request",
        "Invalid body.",
        parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      );
    }
    const data = await updateOrderFromApi(orderNumber, parsed.data, auth.caller.name);
    return NextResponse.json({ data });
  });
}
