import { describe, expect, it } from "vitest";

import { allowedPaymentMethods } from "@/lib/checkout/rules";
import { buildCheckoutLines } from "@/lib/orders/checkout-lines";
import {
  computeSignature,
  parseSignatureHeader,
  verifyPaymongoSignature,
} from "@/lib/payments/paymongo-signature";

const SECRET = "whsk_test_secret";
const NOW = 1_800_000_000;
const body = JSON.stringify({
  data: { id: "evt_1", attributes: { type: "checkout_session.payment.paid" } },
});
const sig = (b = body, t = NOW, s = SECRET) => computeSignature(s, t, b);

describe("PayMongo signature", () => {
  it("parses the header", () => {
    expect(parseSignatureHeader("t=123,te=abc,li=")).toEqual({
      timestamp: 123,
      test: "abc",
      live: null,
    });
    expect(parseSignatureHeader("garbage")).toBeNull();
    expect(parseSignatureHeader(null)).toBeNull();
  });

  it("accepts a valid test-mode signature", () => {
    expect(
      verifyPaymongoSignature({
        header: `t=${NOW},te=${sig()},li=`,
        rawBody: body,
        secret: SECRET,
        livemode: false,
        nowSeconds: NOW,
      }),
    ).toBe(true);
  });

  it("checks the live signature in live mode", () => {
    const header = `t=${NOW},te=,li=${sig()}`;
    expect(
      verifyPaymongoSignature({
        header,
        rawBody: body,
        secret: SECRET,
        livemode: true,
        nowSeconds: NOW,
      }),
    ).toBe(true);
    expect(
      verifyPaymongoSignature({
        header,
        rawBody: body,
        secret: SECRET,
        livemode: false,
        nowSeconds: NOW,
      }),
    ).toBe(false);
  });

  it("rejects a tampered body, a wrong secret and stale timestamps", () => {
    const header = `t=${NOW},te=${sig()}`;
    expect(
      verifyPaymongoSignature({
        header,
        rawBody: body.replace("evt_1", "evt_2"),
        secret: SECRET,
        livemode: false,
        nowSeconds: NOW,
      }),
    ).toBe(false);
    expect(
      verifyPaymongoSignature({
        header,
        rawBody: body,
        secret: "other",
        livemode: false,
        nowSeconds: NOW,
      }),
    ).toBe(false);
    expect(
      verifyPaymongoSignature({
        header,
        rawBody: body,
        secret: SECRET,
        livemode: false,
        nowSeconds: NOW + 3600,
      }),
    ).toBe(false);
    expect(
      verifyPaymongoSignature({
        header: `t=${NOW},te=nothex`,
        rawBody: body,
        secret: SECRET,
        livemode: false,
        nowSeconds: NOW,
      }),
    ).toBe(false);
  });
});

describe("buildCheckoutLines", () => {
  const items = [
    {
      productCode: "C-RP100",
      productName: "Roofing Paint",
      colorName: "White",
      customColorCode: null,
      unit: "gal",
      quantity: 2,
      unitPriceCentavos: 75_000,
    },
    {
      productCode: "C-EP46",
      productName: "Epoxy Primer",
      colorName: null,
      customColorCode: null,
      unit: "gal",
      quantity: 1,
      unitPriceCentavos: 140_000,
    },
  ];

  it("adds a delivery line and matches the order total", () => {
    const lines = buildCheckoutLines({
      totalCentavos: 340_000,
      deliveryFeeCentavos: 50_000,
      vatMode: "INCLUSIVE",
      vatCentavos: 36_429,
      items,
    });
    expect(lines.map((l) => l.name)).toEqual([
      "C-RP100 Roofing Paint",
      "C-EP46 Epoxy Primer",
      "Delivery fee",
    ]);
    expect(lines.reduce((s, l) => s + l.amount * l.quantity, 0)).toBe(340_000);
  });

  it("adds a VAT line when prices exclude VAT", () => {
    const lines = buildCheckoutLines({
      totalCentavos: 324_800,
      deliveryFeeCentavos: 0,
      vatMode: "EXCLUSIVE",
      vatCentavos: 34_800,
      items,
    });
    expect(lines.at(-1)).toMatchObject({ name: "VAT (12%)", amount: 34_800 });
  });

  it("refuses lines that don't add up (never charge a different amount)", () => {
    expect(() =>
      buildCheckoutLines({
        totalCentavos: 1,
        deliveryFeeCentavos: 0,
        vatMode: "INCLUSIVE",
        vatCentavos: 0,
        items,
      }),
    ).toThrow(/do not match/);
  });
});

describe("online payment availability (when PayMongo is switched on)", () => {
  const WITH_PAYMONGO = ["PAYMONGO", "GCASH", "BANK_TRANSFER", "COD"] as const;
  const zone = (fee: number | null) => ({
    code: "z",
    name: "Z",
    feeCentavos: fee,
    codAllowed: false,
    regionCodes: [],
    provinceCodes: [],
  });
  it("is hidden when the delivery fee is still to be quoted", () => {
    expect(
      allowedPaymentMethods({
        fulfillment: "DELIVERY",
        zone: zone(null),
        paymongoEnabled: true,
        payOnPickupAllowed: true,
        offered: WITH_PAYMONGO,
      }),
    ).not.toContain("PAYMONGO");
    expect(
      allowedPaymentMethods({
        fulfillment: "DELIVERY",
        zone: zone(50_000),
        paymongoEnabled: true,
        payOnPickupAllowed: true,
        offered: WITH_PAYMONGO,
      }),
    ).toContain("PAYMONGO");
    expect(
      allowedPaymentMethods({
        fulfillment: "PICKUP",
        zone: null,
        paymongoEnabled: true,
        payOnPickupAllowed: true,
        offered: WITH_PAYMONGO,
      }),
    ).toContain("PAYMONGO");
  });
});
