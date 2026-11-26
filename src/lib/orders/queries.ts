import "server-only";

import { db } from "@/lib/db";

/** Order for the customer's confirmation page, looked up by its unguessable token. */
export async function getOrderByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  return db.order.findUnique({
    where: { publicToken: token },
    select: {
      orderNumber: true,
      publicToken: true,
      status: true,
      paymentMethod: true,
      paymentStatus: true,
      fulfillment: true,
      customerName: true,
      company: true,
      email: true,
      phone: true,
      regionName: true,
      provinceName: true,
      cityName: true,
      barangayName: true,
      street: true,
      landmark: true,
      postalCode: true,
      preferredDate: true,
      subtotalCentavos: true,
      deliveryFeeCentavos: true,
      vatMode: true,
      vatCentavos: true,
      totalCentavos: true,
      customerNotes: true,
      createdAt: true,
      items: {
        orderBy: { id: "asc" },
        select: {
          id: true,
          productCode: true,
          productName: true,
          colorName: true,
          colorHex: true,
          customColorCode: true,
          unit: true,
          quantity: true,
          unitPriceCentavos: true,
          lineTotalCentavos: true,
        },
      },
      statusHistory: {
        orderBy: { createdAt: "asc" },
        select: { toStatus: true, createdAt: true, note: true },
      },
    },
  });
}

export type PublicOrder = NonNullable<Awaited<ReturnType<typeof getOrderByToken>>>;

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PAID: "Paid",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing (mixing / tinting)",
  READY_FOR_PICKUP: "Ready for pick-up",
  OUT_FOR_DELIVERY: "Out for delivery",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  UNPAID: "Unpaid",
  AWAITING_VERIFICATION: "Proof received — verifying",
  PAID: "Paid",
  FAILED: "Payment failed",
  REFUNDED: "Refunded",
};
