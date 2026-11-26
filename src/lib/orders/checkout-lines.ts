import type { CheckoutLine } from "@/lib/payments/paymongo";

/**
 * PayMongo line items for an order. They must add up exactly to the order total:
 * items (+ delivery fee) (+ VAT when prices are VAT-exclusive).
 */
export function buildCheckoutLines(order: {
  totalCentavos: number;
  deliveryFeeCentavos: number | null;
  vatMode: "INCLUSIVE" | "EXCLUSIVE";
  vatCentavos: number;
  items: {
    productCode: string | null;
    productName: string;
    colorName: string | null;
    customColorCode: string | null;
    unit: string;
    quantity: number;
    unitPriceCentavos: number;
  }[];
}): CheckoutLine[] {
  const lines: CheckoutLine[] = order.items.map((i) => ({
    name: [i.productCode, i.productName].filter(Boolean).join(" "),
    description: [i.colorName, i.customColorCode, i.unit].filter(Boolean).join(" · "),
    amount: i.unitPriceCentavos,
    quantity: i.quantity,
  }));
  if (order.deliveryFeeCentavos) {
    lines.push({ name: "Delivery fee", amount: order.deliveryFeeCentavos, quantity: 1 });
  }
  if (order.vatMode === "EXCLUSIVE" && order.vatCentavos > 0) {
    lines.push({ name: "VAT (12%)", amount: order.vatCentavos, quantity: 1 });
  }
  const sum = lines.reduce((s, l) => s + l.amount * l.quantity, 0);
  if (sum !== order.totalCentavos) {
    throw new Error(
      `Checkout lines (${sum}) do not match the order total (${order.totalCentavos})`,
    );
  }
  return lines;
}
