import { describe, expect, it } from "vitest";

import {
  colorUpsertSchema,
  isSettingKey,
  productPatchSchema,
  SETTING_SCHEMAS,
  variantBulkSchema,
  variantPatchSchema,
  zonePatchSchema,
} from "@/lib/admin/schemas";
import { storeConfig } from "@/config/store";

describe("settings validation", () => {
  it("accepts the shipped defaults", () => {
    expect(SETTING_SCHEMAS.pickup.safeParse(storeConfig.pickup).success).toBe(true);
    expect(SETTING_SCHEMAS.announcement.safeParse(storeConfig.announcement).success).toBe(true);
    expect(SETTING_SCHEMAS.vat.safeParse(storeConfig.vat).success).toBe(true);
    expect(SETTING_SCHEMAS.bankAccounts.safeParse(storeConfig.bankAccounts).success).toBe(true);
  });

  it("rejects bad values", () => {
    expect(SETTING_SCHEMAS.bankAccounts.safeParse([]).success).toBe(false);
    expect(SETTING_SCHEMAS.minimumOrderCentavos.safeParse(12.5).success).toBe(false);
    expect(SETTING_SCHEMAS.minimumOrderCentavos.safeParse(-1).success).toBe(false);
    expect(
      SETTING_SCHEMAS.announcement.safeParse({
        enabled: true,
        text: "Sale!",
        href: "javascript:alert(1)",
      }).success,
    ).toBe(false);
    expect(
      SETTING_SCHEMAS.announcement.safeParse({
        enabled: true,
        text: "Sale!",
        href: "http://insecure.example",
      }).success,
    ).toBe(false);
  });

  it("knows the editable keys", () => {
    expect(isSettingKey("bankAccounts")).toBe(true);
    expect(isSettingKey("databaseUrl")).toBe(false);
  });
});

describe("catalog validation", () => {
  it("validates variant updates and bulk batches", () => {
    expect(variantPatchSchema.safeParse({ priceCentavos: 78_000 }).success).toBe(true);
    expect(variantPatchSchema.safeParse({ priceCentavos: null }).success).toBe(true); // → quote only
    expect(variantPatchSchema.safeParse({ priceCentavos: 780.5 }).success).toBe(false);
    expect(variantPatchSchema.safeParse({}).success).toBe(false);
    expect(variantPatchSchema.safeParse({ priceCentavos: 1, sku: "x" }).success).toBe(false); // strict
    expect(
      variantBulkSchema.safeParse([
        { sku: "C-RP100-WHT", priceCentavos: 78_000 },
        { sku: "C-RP100-BLK", isAvailable: false },
      ]).success,
    ).toBe(true);
    expect(
      variantBulkSchema.safeParse([
        { sku: "C-RP100-WHT", priceCentavos: 1 },
        { sku: "C-RP100-WHT", priceCentavos: 2 },
      ]).success,
    ).toBe(false);
  });

  it("validates product, zone and color changes", () => {
    expect(productPatchSchema.safeParse({ isFeatured: true, coverageSqmPerUnit: 25 }).success).toBe(
      true,
    );
    expect(productPatchSchema.safeParse({ slug: "hijack" }).success).toBe(false);
    expect(zonePatchSchema.safeParse({ feeCentavos: null }).success).toBe(true);
    expect(zonePatchSchema.safeParse({ provinceCodes: ["042100000"] }).success).toBe(false); // 9 digits
    expect(colorUpsertSchema.safeParse({ name: "SM Blue", hex: "#1f5fa8" }).success).toBe(true);
    expect(colorUpsertSchema.safeParse({ name: "SM Blue", hex: "blue" }).success).toBe(false);
  });
});
