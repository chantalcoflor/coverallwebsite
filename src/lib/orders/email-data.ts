import "server-only";

import { db } from "@/lib/db";
import type { OrderForEmail } from "@/lib/email/templates";

/** Loads an order in the shape the email templates need. */
export async function loadOrderForEmail(orderId: string): Promise<OrderForEmail | null> {
  const o = await db.order.findUnique({
    where: { id: orderId },
    include: { items: { orderBy: { id: "asc" } } },
  });
  if (!o) return null;
  return {
    orderNumber: o.orderNumber,
    token: o.publicToken,
    customerName: o.customerName,
    company: o.company,
    email: o.email,
    phone: o.phone,
    fulfillment: o.fulfillment,
    paymentMethod: o.paymentMethod,
    addressLine:
      o.fulfillment === "DELIVERY"
        ? [o.street, o.barangayName, o.cityName, o.provinceName, o.regionName, o.postalCode]
            .filter(Boolean)
            .join(", ")
        : null,
    customerNotes: o.customerNotes,
    subtotalCentavos: o.subtotalCentavos,
    deliveryFeeCentavos: o.deliveryFeeCentavos,
    vatCentavos: o.vatCentavos,
    vatMode: o.vatMode,
    totalCentavos: o.totalCentavos,
    paymongoPaymentMethodUsed: o.paymongoPaymentMethodUsed,
    items: o.items.map((i) => ({
      productCode: i.productCode,
      productName: i.productName,
      colorName: i.colorName,
      customColorCode: i.customColorCode,
      unit: i.unit,
      quantity: i.quantity,
      unitPriceCentavos: i.unitPriceCentavos,
      lineTotalCentavos: i.lineTotalCentavos,
    })),
  };
}
