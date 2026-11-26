import { NextResponse, type NextRequest } from "next/server";

import { db } from "@/lib/db";
import { renderOrderPdf } from "@/lib/pdf/order-pdf";

/** GET /api/orders/<token>/pdf — the customer's printable order form. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/orders/[token]/pdf">) {
  const { token } = await ctx.params;
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const order = await db.order.findUnique({ where: { publicToken: token }, select: { id: true } });
  if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const pdf = await renderOrderPdf(order.id);
  if (!pdf) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new NextResponse(new Uint8Array(pdf.content), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${pdf.filename}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
