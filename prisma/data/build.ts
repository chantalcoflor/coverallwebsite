/**
 * Pure transforms from catalog source data to DB rows (unit-tested; used by seed.ts).
 */
import type { CatalogProduct } from "../../src/data/catalog";

export type SeedVariantKind = "STANDARD" | "WHITE" | "BLACK" | "CUSTOM";

export interface SeedVariant {
  kind: SeedVariantKind;
  name: string;
  sku: string;
  priceCentavos: number | null;
  sortOrder: number;
}

const toCentavos = (pesos: number): number => Math.round(pesos * 100);

/** "Self-Levelling Epoxy Floor Coating" + "C-SLE" -> "c-sle-self-levelling-epoxy-floor-coating" */
export function productSlug(p: Pick<CatalogProduct, "code" | "name">): string {
  return slugify(p.code ? `${p.code} ${p.name}` : p.name);
}

export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // strip combining accents
    .replace(/°/g, "") // strip degree sign
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Stable SKU base: "C-PU 202F" -> "C-PU202F"; uncoded items use their name. */
export function skuBase(p: Pick<CatalogProduct, "code" | "name">): string {
  const source = p.code ?? p.name;
  return source
    .toUpperCase()
    .replace(/\s+/g, "")
    .replace(/[^A-Z0-9-]/g, "");
}

/**
 * Swatch products -> WHITE, BLACK, CUSTOM. Range rule: White/Black = low end, Custom = high end;
 * `colorPrices.White` / `colorPrices.Black` override the White / Black price.
 * Everything else -> a single STANDARD variant. Quote-only -> price null.
 */
export function buildVariants(p: CatalogProduct): SeedVariant[] {
  const base = skuBase(p);
  const [low, high] =
    p.price === null ? [null, null] : Array.isArray(p.price) ? p.price : [p.price, p.price];

  if (!p.swatches) {
    return [
      {
        kind: "STANDARD",
        name: "Standard",
        sku: `${base}-STD`,
        priceCentavos: low === null ? null : toCentavos(low),
        sortOrder: 0,
      },
    ];
  }

  const lowC = low === null ? null : toCentavos(low);
  const highC = high === null ? null : toCentavos(high);
  const fixed = (name: "White" | "Black") => {
    const own = p.colorPrices?.[name];
    return lowC === null ? null : own !== undefined ? toCentavos(own) : lowC;
  };
  return [
    {
      kind: "WHITE",
      name: "White",
      sku: `${base}-WHT`,
      priceCentavos: fixed("White"),
      sortOrder: 0,
    },
    {
      kind: "BLACK",
      name: "Black",
      sku: `${base}-BLK`,
      priceCentavos: fixed("Black"),
      sortOrder: 1,
    },
    {
      kind: "CUSTOM",
      name: "Custom Color",
      sku: `${base}-CUS`,
      priceCentavos: highC,
      sortOrder: 2,
    },
  ];
}

export interface SeedColor {
  name: string;
  hex: string;
  /** null → the Custom Color variant price */
  priceCentavos: number | null;
  sortOrder: number;
}

/** Named factory colors with their own price (from `colorPrices`) when the list gives one. */
export function buildColors(p: CatalogProduct, hexByName: Record<string, string>): SeedColor[] {
  return (p.colors ?? []).map((name, i) => {
    const hex = hexByName[name];
    if (!hex) throw new Error(`No hex for color "${name}" (${p.code})`);
    const own = p.colorPrices?.[name];
    return {
      name,
      hex,
      priceCentavos: p.price === null || own === undefined ? null : toCentavos(own),
      sortOrder: i,
    };
  });
}
