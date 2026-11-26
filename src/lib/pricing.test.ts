import { describe, expect, it } from "vitest";

import { formatPHP, formatPHPCompact, pesosToCentavos } from "./money";
import { type PricedVariant, priceLabel, priceRange, unitPriceFor } from "./pricing";

const v = (overrides: Partial<PricedVariant>): PricedVariant => ({
  kind: "STANDARD",
  priceCentavos: 100_000,
  dealerPriceCentavos: null,
  isAvailable: true,
  ...overrides,
});

const RETAIL = { isDealer: false };
const DEALER = { isDealer: true };

describe("money", () => {
  it("formats centavos as Philippine pesos", () => {
    expect(formatPHP(98_000)).toBe("₱980.00");
    expect(formatPHP(123_456_789)).toBe("₱1,234,567.89");
    expect(formatPHPCompact(98_000)).toBe("₱980");
    expect(formatPHPCompact(650)).toBe("₱6.50");
  });

  it("converts pesos to centavos without float drift", () => {
    expect(pesosToCentavos(980)).toBe(98_000);
    expect(pesosToCentavos(19.99)).toBe(1_999);
    expect(pesosToCentavos(0.1 + 0.2)).toBe(30);
  });

  it("rejects non-integer centavos", () => {
    expect(() => formatPHP(10.5)).toThrow(RangeError);
    expect(() => pesosToCentavos(Number.NaN)).toThrow(RangeError);
  });
});

describe("unitPriceFor", () => {
  it("charges retail price to non-dealers even when a dealer price exists", () => {
    expect(unitPriceFor(v({ dealerPriceCentavos: 80_000 }), RETAIL)).toBe(100_000);
  });

  it("charges dealer price to dealers when set", () => {
    expect(unitPriceFor(v({ dealerPriceCentavos: 80_000 }), DEALER)).toBe(80_000);
  });

  it("falls back to retail price for dealers when no dealer price is set", () => {
    expect(unitPriceFor(v({}), DEALER)).toBe(100_000);
  });

  it("returns null for Request-a-Quote variants, even for dealers", () => {
    expect(
      unitPriceFor(v({ priceCentavos: null, dealerPriceCentavos: 50_000 }), DEALER),
    ).toBeNull();
  });
});

describe("priceRange / priceLabel", () => {
  const lx01 = [
    v({ kind: "WHITE", priceCentavos: 55_000 }),
    v({ kind: "BLACK", priceCentavos: 55_000 }),
    v({ kind: "CUSTOM", priceCentavos: 98_000 }),
  ];

  it('shows "from ₱X" for ranged products', () => {
    expect(priceLabel(priceRange(lx01, RETAIL))).toBe("from ₱550");
  });

  it("shows a plain price when all variants cost the same", () => {
    expect(priceLabel(priceRange([v({ priceCentavos: 82_000 })], RETAIL))).toBe("₱820");
  });

  it("ignores unavailable variants", () => {
    const range = priceRange(
      [...lx01.slice(0, 2).map((x) => ({ ...x, isAvailable: false })), lx01[2]!],
      RETAIL,
    );
    expect(range).toEqual({ minCentavos: 98_000, maxCentavos: 98_000 });
  });

  it("returns null (Request a Quote) when nothing is priced", () => {
    expect(priceRange([v({ priceCentavos: null })], RETAIL)).toBeNull();
    expect(priceLabel(null)).toBeNull();
  });
});
