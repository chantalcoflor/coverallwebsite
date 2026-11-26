/**
 * Order status rules (pure; unit-tested). Used by the /api/v1 back-office API.
 */
export type OrderStatusName =
  | "PENDING_PAYMENT"
  | "PAID"
  | "CONFIRMED"
  | "PROCESSING"
  | "READY_FOR_PICKUP"
  | "OUT_FOR_DELIVERY"
  | "COMPLETED"
  | "CANCELLED"
  | "REFUNDED";

const NEXT: Record<OrderStatusName, OrderStatusName[]> = {
  PENDING_PAYMENT: ["PAID", "CONFIRMED", "CANCELLED"],
  PAID: [
    "CONFIRMED",
    "PROCESSING",
    "READY_FOR_PICKUP",
    "OUT_FOR_DELIVERY",
    "CANCELLED",
    "REFUNDED",
  ],
  CONFIRMED: ["PROCESSING", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY", "COMPLETED", "CANCELLED"],
  PROCESSING: ["READY_FOR_PICKUP", "OUT_FOR_DELIVERY", "CANCELLED"],
  READY_FOR_PICKUP: ["COMPLETED", "CANCELLED"],
  OUT_FOR_DELIVERY: ["COMPLETED", "CONFIRMED"],
  COMPLETED: ["REFUNDED"],
  CANCELLED: [],
  REFUNDED: [],
};

export function canTransition(
  from: OrderStatusName,
  to: OrderStatusName,
  fulfillment: "DELIVERY" | "PICKUP",
): { ok: true } | { ok: false; reason: string } {
  if (from === to) return { ok: false, reason: `Order is already ${to}.` };
  if (to === "OUT_FOR_DELIVERY" && fulfillment === "PICKUP") {
    return { ok: false, reason: "Pick-up orders can't go out for delivery." };
  }
  if (to === "READY_FOR_PICKUP" && fulfillment === "DELIVERY") {
    return { ok: false, reason: "Delivery orders can't be ready for pick-up." };
  }
  if (!NEXT[from].includes(to))
    return { ok: false, reason: `Can't change an order from ${from} to ${to}.` };
  return { ok: true };
}

/** Statuses the customer is emailed about when the CRM sets them. */
export const CUSTOMER_NOTIFIED_STATUSES: OrderStatusName[] = [
  "CONFIRMED",
  "PROCESSING",
  "READY_FOR_PICKUP",
  "OUT_FOR_DELIVERY",
  "COMPLETED",
  "CANCELLED",
  "REFUNDED",
];

export const STATUS_MESSAGES: Record<OrderStatusName, { title: string; body: string }> = {
  PENDING_PAYMENT: { title: "Awaiting payment", body: "Your order is waiting for payment." },
  PAID: { title: "Payment received", body: "We've received your payment." },
  CONFIRMED: { title: "Order confirmed", body: "Your order is confirmed and scheduled." },
  PROCESSING: {
    title: "Being prepared",
    body: "We're preparing your order (mixing and tinting custom colors where needed).",
  },
  READY_FOR_PICKUP: {
    title: "Ready for pick-up",
    body: "Your order is ready for pick-up at our Naic, Cavite plant. Please bring your order number.",
  },
  OUT_FOR_DELIVERY: {
    title: "Out for delivery",
    body: "Your order is on its way. Our driver will contact you before arrival.",
  },
  COMPLETED: {
    title: "Completed",
    body: "Your order is complete. Thank you for choosing COVERALL!",
  },
  CANCELLED: {
    title: "Cancelled",
    body: "Your order has been cancelled. If you paid, our team will arrange your refund.",
  },
  REFUNDED: { title: "Refunded", body: "Your payment has been refunded." },
};
