import { describe, expect, it } from "vitest";

import {
  allowedPaymentMethods,
  computeTotals,
  normalizePhMobile,
  resolveZone,
  type ZoneRule,
} from "@/lib/checkout/rules";
import { checkoutSchema } from "@/lib/checkout/schema";
import { storeConfig } from "@/config/store";

const zones: ZoneRule[] = storeConfig.deliveryZones.map((z) => ({
  ...z,
  regionCodes: [...z.regionCodes],
  provinceCodes: [...z.provinceCodes],
}));

describe("normalizePhMobile", () => {
  it.each([
    ["0917 123 4567", "+639171234567"],
    ["+63 917-123-4567", "+639171234567"],
    ["639171234567", "+639171234567"],
    ["(0917) 123.4567", "+639171234567"],
  ])("%s → %s", (input, out) => expect(normalizePhMobile(input)).toBe(out));

  it.each(["02 8664 8860", "0817 123 4567", "12345", "091712345678"])("rejects %s", (input) =>
    expect(normalizePhMobile(input)).toBeNull(),
  );
});

describe("resolveZone", () => {
  it("matches Cavite by province before CALABARZON by region", () => {
    expect(resolveZone(zones, "0400000000", "0402100000")?.code).toBe("cavite");
    expect(resolveZone(zones, "0400000000", "0403400000")?.code).toBe("rest-of-luzon"); // Laguna
  });
  it("matches Metro Manila by region (no province)", () => {
    expect(resolveZone(zones, "1300000000", null)?.code).toBe("metro-manila");
  });
  it("returns the quote-on-confirmation zone for Visayas/Mindanao", () => {
    const z = resolveZone(zones, "0700000000", "0702200000");
    expect(z?.code).toBe("vis-min");
    expect(z?.feeCentavos).toBeNull();
  });
  it("returns null for unknown regions", () => {
    expect(resolveZone(zones, "9900000000", null)).toBeNull();
  });
});

describe("computeTotals", () => {
  const vat = { mode: "inclusive" as const, rateBps: 1200 };
  it("extracts inclusive VAT from subtotal + delivery", () => {
    const t = computeTotals(112_000, 0, vat);
    expect(t.totalCentavos).toBe(112_000);
    expect(t.vatCentavos).toBe(12_000);
    const d = computeTotals(100_000, 50_000, vat);
    expect(d.totalCentavos).toBe(150_000);
    expect(d.vatCentavos).toBe(Math.round((150_000 * 1200) / 11_200));
  });
  it("leaves a quoted delivery fee out of the total", () => {
    const t = computeTotals(100_000, null, vat);
    expect(t.deliveryFeeCentavos).toBeNull();
    expect(t.totalCentavos).toBe(100_000);
  });
  it("adds VAT on top in exclusive mode", () => {
    const t = computeTotals(100_000, 0, { mode: "exclusive", rateBps: 1200 });
    expect(t.vatCentavos).toBe(12_000);
    expect(t.totalCentavos).toBe(112_000);
  });
});

describe("allowedPaymentMethods", () => {
  const cavite = zones.find((z) => z.code === "cavite")!;
  const visMin = zones.find((z) => z.code === "vis-min")!;
  it("offers GCash, bank transfer and COD (COD only where the zone allows it, fee fixed)", () => {
    expect(
      allowedPaymentMethods({
        fulfillment: "DELIVERY",
        zone: cavite,
        paymongoEnabled: true,
        payOnPickupAllowed: true,
      }),
    ).toEqual(["GCASH", "BANK_TRANSFER", "COD"]);
    expect(
      allowedPaymentMethods({
        fulfillment: "DELIVERY",
        zone: visMin,
        paymongoEnabled: false,
        payOnPickupAllowed: true,
      }),
    ).toEqual(["GCASH", "BANK_TRANSFER"]);
  });
  it("pick-up orders pay first: GCash or bank transfer only", () => {
    expect(
      allowedPaymentMethods({
        fulfillment: "PICKUP",
        zone: null,
        paymongoEnabled: false,
        payOnPickupAllowed: true,
      }),
    ).toEqual(["GCASH", "BANK_TRANSFER"]);
  });
  it("PayMongo and pay-on-pickup can still be switched back on via `offered`", () => {
    const all = ["PAYMONGO", "GCASH", "BANK_TRANSFER", "COD", "PAY_ON_PICKUP"] as const;
    expect(
      allowedPaymentMethods({
        fulfillment: "PICKUP",
        zone: null,
        paymongoEnabled: true,
        payOnPickupAllowed: true,
        offered: all,
      }),
    ).toEqual(["PAYMONGO", "GCASH", "BANK_TRANSFER", "PAY_ON_PICKUP"]);
  });
});

describe("checkoutSchema", () => {
  const base = {
    customerName: "Juan dela Cruz",
    email: "juan@example.com",
    phone: "0917 123 4567",
    customerType: "HOMEOWNER",
    paymentMethod: "BANK_TRANSFER",
    agreeToTerms: true,
    lines: [{ variantId: "v1", quantity: 2, colorName: null, customColorCode: null }],
  };
  it("accepts a pick-up order without an address", () => {
    expect(checkoutSchema.safeParse({ ...base, fulfillment: "PICKUP" }).success).toBe(true);
  });
  it("requires an address for delivery", () => {
    const r = checkoutSchema.safeParse({ ...base, fulfillment: "DELIVERY" });
    expect(r.success).toBe(false);
    expect(r.error?.issues.some((i) => i.path[0] === "address")).toBe(true);
  });
  it("never accepts client prices (unknown keys are stripped)", () => {
    const r = checkoutSchema.safeParse({
      ...base,
      fulfillment: "PICKUP",
      lines: [{ ...base.lines[0], unitPriceCentavos: 1 }],
    });
    expect(r.success).toBe(true);
    expect(r.data?.lines[0]).not.toHaveProperty("unitPriceCentavos");
  });
  it("requires agreement to the terms", () => {
    expect(
      checkoutSchema.safeParse({ ...base, fulfillment: "PICKUP", agreeToTerms: false }).success,
    ).toBe(false);
  });
});
