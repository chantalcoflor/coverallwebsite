/**
 * Checkout business rules (pure — shared by the browser preview and the server, which is
 * the only place totals are trusted).
 */

export type PaymentMethodName = "PAYMONGO" | "GCASH" | "BANK_TRANSFER" | "COD" | "PAY_ON_PICKUP";

/** Offered at checkout (src/config/store.ts): GCash, bank-to-bank transfer, cash on delivery. */
export const OFFERED_PAYMENT_METHODS: readonly PaymentMethodName[] = [
  "GCASH",
  "BANK_TRANSFER",
  "COD",
];
export type FulfillmentName = "DELIVERY" | "PICKUP";

export interface ZoneRule {
  code: string;
  name: string;
  /** null → fee quoted after the order (e.g. Visayas/Mindanao) */
  feeCentavos: number | null;
  codAllowed: boolean;
  regionCodes: string[];
  provinceCodes: string[];
}

/**
 * "0917 123 4567", "+63 917-123-4567", "639171234567" → "+639171234567".
 * Returns null for anything that is not a Philippine mobile number.
 */
export function normalizePhMobile(input: string): string | null {
  const digits = input.replace(/[^\d+]/g, "").replace(/^\+/, "");
  let local: string | null = null;
  if (/^09\d{9}$/.test(digits)) local = digits.slice(1);
  else if (/^639\d{9}$/.test(digits)) local = digits.slice(2);
  else if (/^9\d{9}$/.test(digits)) local = digits;
  return local ? `+63${local}` : null;
}

/** Province match wins over region match (Cavite is inside CALABARZON / Rest of Luzon). */
export function resolveZone(
  zones: ZoneRule[],
  regionCode10: string,
  provinceCode10: string | null,
): ZoneRule | null {
  if (provinceCode10) {
    const byProvince = zones.find((z) => z.provinceCodes.includes(provinceCode10));
    if (byProvince) return byProvince;
  }
  return zones.find((z) => z.regionCodes.includes(regionCode10)) ?? null;
}

export interface Totals {
  subtotalCentavos: number;
  /** null when the zone's fee is quoted later */
  deliveryFeeCentavos: number | null;
  vatCentavos: number;
  totalCentavos: number;
}

/**
 * VAT-inclusive pricing: prices already contain VAT, so VAT is the inclusive share
 * total × rate / (1 + rate), rounded to the centavo. With exclusive mode VAT is added on top.
 */
export function computeTotals(
  subtotalCentavos: number,
  deliveryFeeCentavos: number | null,
  vat: { mode: "inclusive" | "exclusive"; rateBps: number },
): Totals {
  const taxable = subtotalCentavos + (deliveryFeeCentavos ?? 0);
  if (vat.mode === "inclusive") {
    const vatCentavos = Math.round((taxable * vat.rateBps) / (10_000 + vat.rateBps));
    return { subtotalCentavos, deliveryFeeCentavos, vatCentavos, totalCentavos: taxable };
  }
  const vatCentavos = Math.round((taxable * vat.rateBps) / 10_000);
  return {
    subtotalCentavos,
    deliveryFeeCentavos,
    vatCentavos,
    totalCentavos: taxable + vatCentavos,
  };
}

/** Which payment methods the customer may choose for this fulfilment/zone. */
export function allowedPaymentMethods(opts: {
  fulfillment: FulfillmentName;
  zone: ZoneRule | null;
  paymongoEnabled: boolean;
  payOnPickupAllowed: boolean;
  /** Methods the store offers at all (default: GCash, bank transfer, COD) */
  offered?: readonly PaymentMethodName[];
}): PaymentMethodName[] {
  const offered = new Set(opts.offered ?? OFFERED_PAYMENT_METHODS);
  const out: PaymentMethodName[] = [];
  // Online payment needs a known total: not for delivery zones whose fee is quoted later.
  const feeUnknown = opts.fulfillment === "DELIVERY" && opts.zone?.feeCentavos === null;
  if (offered.has("PAYMONGO") && opts.paymongoEnabled && !feeUnknown) out.push("PAYMONGO");
  if (offered.has("GCASH")) out.push("GCASH");
  if (offered.has("BANK_TRANSFER")) out.push("BANK_TRANSFER");
  if (
    offered.has("COD") &&
    opts.fulfillment === "DELIVERY" &&
    opts.zone?.codAllowed &&
    opts.zone.feeCentavos !== null
  ) {
    out.push("COD");
  }
  if (offered.has("PAY_ON_PICKUP") && opts.fulfillment === "PICKUP" && opts.payOnPickupAllowed)
    out.push("PAY_ON_PICKUP");
  return out;
}

export const PAYMENT_LABELS: Record<PaymentMethodName, { title: string; detail: string }> = {
  PAYMONGO: {
    title: "Pay online",
    detail: "GCash, Maya, cards, QR Ph and online banking via PayMongo",
  },
  GCASH: {
    title: "GCash",
    detail: "Send to our GCash number, then upload the screenshot on your order page",
  },
  BANK_TRANSFER: {
    title: "Bank-to-bank transfer",
    detail: "Transfer to our bank account, then upload your proof of payment on the order page",
  },
  COD: { title: "Cash on delivery", detail: "Pay the driver when your order arrives" },
  PAY_ON_PICKUP: { title: "Pay on pick-up", detail: "Pay at our Naic plant when you collect" },
};
