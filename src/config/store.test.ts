import { describe, expect, it } from "vitest";

import { site } from "./site";
import { storeConfig } from "./store";

describe("storeConfig", () => {
  it("has unique delivery zone codes", () => {
    const codes = storeConfig.deliveryZones.map((z) => z.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("never assigns a PSGC region to two zones", () => {
    const regions = storeConfig.deliveryZones.flatMap((z) => z.regionCodes);
    expect(new Set(regions).size).toBe(regions.length);
  });

  it("stores money as integer centavos", () => {
    for (const zone of storeConfig.deliveryZones) {
      if (zone.feeCentavos !== null) expect(Number.isInteger(zone.feeCentavos)).toBe(true);
    }
    expect(Number.isInteger(storeConfig.minimumOrderCentavos)).toBe(true);
  });

  it("defaults to 12% VAT-inclusive pricing", () => {
    expect(storeConfig.vat).toEqual({ mode: "inclusive", rateBps: 1200 });
  });

  it("caps uploads at 5 MB", () => {
    expect(storeConfig.uploads.maxBytes).toBe(5 * 1024 * 1024);
  });
});

describe("site", () => {
  it("uses the official company email", () => {
    expect(site.contact.email).toBe("coverall.incorporated@gmail.com");
  });
});
