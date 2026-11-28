import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { buildColors, buildVariants, productSlug, skuBase, slugify } from "../../prisma/data/build";
import { categories, colorHex, paintSystems, products } from "../../src/data/catalog";
import { technicalDataSheets } from "../../src/data/technical-data-sheets";

/**
 * Per-color prices from the Nov 2026 price list (main table), transcribed independently.
 * White / Black are the White / Black variant prices; others are named Custom colors.
 */
const COLOR_PRICES: Record<string, Record<string, number>> = {
  "C-LX01": { White: 550, Green: 550, Orange: 700, Red: 980 },
  "C-LX02": {
    White: 800,
    Cream: 800,
    Brown: 800,
    Yellow: 850,
    Green: 1000,
    Ivory: 1000,
    Blue: 1000,
    Rosiana: 1000,
    Red: 1000,
  },
  "C-RP100": {
    "Spanish Red": 750,
    Green: 750,
    "Off White": 750,
    Blue: 820,
    Black: 860,
    White: 900,
    "Cream Surprise": 900,
    Yellow: 950,
    Red: 1100,
  },
};
COLOR_PRICES["C-LX03"] = COLOR_PRICES["C-LX02"]!;

/**
 * The client's "UPDATED PRICE LIST (as of September 1, 2026)", transcribed independently
 * of catalog.ts. [name or code, price in pesos | [low, high] | null, unit, swatches]
 */
const PRICE_LIST: [string, number | [number, number] | null, string, boolean][] = [
  ["C-LX01", [550, 980], "gal", true],
  ["C-LX02", [800, 1000], "gal", true],
  ["C-LX03", [800, 1000], "gal", true],
  ["C-RP100", [750, 1100], "gal", true],
  ["C-C20", 820, "gal", true],
  ["C-SK500", null, "gal", false],
  ["C-C40", 900, "gal", false],
  ["C-C40R", 650, "gal", false],
  ["C-C40HB", 700, "gal", false],
  ["C-C40FC", 1220, "gal", false],
  ["C-EP46", 1450, "gal", true],
  ["C-DPS101", 1400, "gal", false],
  ["C-404HB", 1400, "gal", true],
  ["C-373", 1800, "gal", true],
  ["C-CRC", 2200, "gal", true],
  ["C-SLE", 2100, "gal", true],
  ["C-TLE FG", 2500, "gal", true],
  ["C-T150", 950, "gal", true],
  ["C-PU 202F", 2200, "gal", true], // flat ₱2,200 from the Nov 2026 list
  ["C-PU 202M", 2250, "gal", true],
  ["C-PU 202W", 1600, "gal", true],
  ["C-CRB", 1600, "gal", true],
  ["C-HTC 600F", 4000, "gal", true],
  ["C-HTC 800F", 5000, "gal", true],
  ["C-HTC 1000F", 6000, "gal", true],
  ["C-HTC 1200F", 7000, "gal", true],
  ["C-100G", 2000, "bag (20 kg)", false],
  ["C-101HB", 2000, "gal", false],
  ["C-120LV", 1600, "gal", false],
  ["C-SK300", 350, "bag (20 kg)", false],
  ["C-SK301", 300, "bag (20 kg)", false],
  ["C-TG205", 350, "bag (20 kg)", false],
  ["C-TG206", 450, "bag (20 kg)", false],
  ["C-TC200", 500, "bag (20 kg)", false],
  ["C-TR100", 900, "gal", false],
  ["Accelerator", 900, "liter", false],
  ["Alcohol", null, "liter", false],
  ["Silica Sand", 600, "bag", false],
  ["Calciumine", 6, "kg", false],
];

const findProduct = (key: string) => products.find((p) => p.code === key || p.name === key);

describe("price list (Sept 1, 2026) is fully and exactly represented", () => {
  it.each(PRICE_LIST)("%s", (key, price, unit, swatches) => {
    const p = findProduct(key);
    expect(p, `${key} missing from catalog`).toBeDefined();
    expect(p?.price).toEqual(price);
    expect(p?.unit).toBe(unit);
    expect(p?.swatches).toBe(swatches);
  });
});

describe("catalog integrity", () => {
  it("has unique codes, slugs and SKUs", () => {
    const codes = products.flatMap((p) => (p.code ? [p.code] : []));
    expect(new Set(codes).size).toBe(codes.length);
    const slugs = products.map(productSlug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const skus = products.flatMap((p) => buildVariants(p).map((v) => v.sku));
    expect(new Set(skus).size).toBe(skus.length);
  });

  it("only uses defined categories", () => {
    const slugs = new Set(categories.map((c) => c.slug));
    for (const p of products) expect(slugs.has(p.category), p.name).toBe(true);
  });

  it("has a hex value for every named factory color", () => {
    for (const p of products) {
      for (const c of p.colors ?? [])
        expect(colorHex[c], `${p.code}: ${c}`).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });

  it("only gives named colors to swatch products", () => {
    for (const p of products) if (!p.swatches) expect(p.colors ?? [], p.name).toHaveLength(0);
  });

  it("never offers swatches on Request-a-Quote products", () => {
    for (const p of products) if (p.price === null) expect(p.swatches, p.name).toBe(false);
  });

  it("links only to TDS files that exist and are registered", () => {
    const registered = new Set(technicalDataSheets.map((t) => t.file));
    for (const p of products) {
      if (!p.tds) continue;
      expect(registered.has(p.tds), p.tds).toBe(true);
      expect(existsSync(join(process.cwd(), "public/docs/tds", p.tds)), p.tds).toBe(true);
    }
  });

  it("links every supplied TDS to a product", () => {
    const linked = new Set(products.map((p) => p.tds));
    for (const t of technicalDataSheets) expect(linked.has(t.file), t.file).toBe(true);
  });

  it("builds paint systems only from existing product codes", () => {
    const codes = new Set(products.map((p) => p.code));
    for (const s of paintSystems)
      for (const step of s.steps) expect(codes.has(step.code), step.code).toBe(true);
  });
});

describe("per-color prices (Nov 2026 list)", () => {
  for (const [code, list] of Object.entries(COLOR_PRICES)) {
    it(code, () => {
      const p = findProduct(code);
      if (!p) throw new Error(code);
      const variants = buildVariants(p);
      const colors = buildColors(p, colorHex);
      for (const [name, pesos] of Object.entries(list)) {
        const got =
          name === "White" || name === "Black"
            ? variants.find((v) => v.name === name)?.priceCentavos
            : colors.find((c) => c.name === name)?.priceCentavos;
        expect(got, `${code} ${name}`).toBe(pesos * 100);
      }
      // Every named color on the site is on the list, and colors off the list pay the top price
      expect(colors.map((c) => c.name).sort()).toEqual(
        Object.keys(list)
          .filter((n) => n !== "White" && n !== "Black")
          .sort(),
      );
      expect(variants.find((v) => v.kind === "CUSTOM")?.priceCentavos).toBe(
        Math.max(...Object.values(list)) * 100,
      );
    });
  }
});

describe("buildVariants (range rule)", () => {
  const get = (code: string) => {
    const p = findProduct(code);
    if (!p) throw new Error(code);
    return buildVariants(p);
  };

  it("White & Black use the LOW end, Custom the HIGH end", () => {
    const v = get("C-LX01");
    expect(v.map((x) => [x.kind, x.priceCentavos])).toEqual([
      ["WHITE", 55_000],
      ["BLACK", 55_000],
      ["CUSTOM", 98_000],
    ]);
  });

  it("single-price swatch products price all three swatches the same", () => {
    expect(new Set(get("C-C20").map((x) => x.priceCentavos))).toEqual(new Set([82_000]));
  });

  it("non-swatch products get one STANDARD variant", () => {
    expect(get("C-100G")).toEqual([
      {
        kind: "STANDARD",
        name: "Standard",
        sku: "C-100G-STD",
        priceCentavos: 200_000,
        sortOrder: 0,
      },
    ]);
  });

  it("Request-a-Quote products have a null price", () => {
    expect(get("C-SK500")[0]?.priceCentavos).toBeNull();
  });

  it("stores every price as integer centavos", () => {
    for (const p of products) {
      for (const v of buildVariants(p)) {
        if (v.priceCentavos !== null) expect(Number.isSafeInteger(v.priceCentavos)).toBe(true);
      }
    }
  });
});

describe("slugs and SKUs", () => {
  it("slugifies codes with spaces and symbols", () => {
    expect(slugify("Heat Resistant Coating (400°F–600°F)")).toBe(
      "heat-resistant-coating-400f-600f",
    );
    expect(productSlug({ code: "C-PU 202F", name: "Polyurethane Topcoat" })).toBe(
      "c-pu-202f-polyurethane-topcoat",
    );
  });

  it("builds SKU bases from codes, or names when uncoded", () => {
    expect(skuBase({ code: "C-TLE FG", name: "Tank Lining Epoxy" })).toBe("C-TLEFG");
    expect(skuBase({ code: null, name: "Silica Sand" })).toBe("SILICASAND");
  });
});
