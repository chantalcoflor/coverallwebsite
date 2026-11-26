/**
 * Catalog pricing rules (pure functions — used on the server for every price shown or charged).
 */
import { formatPHPCompact } from "./money";

export type VariantKindName = "STANDARD" | "WHITE" | "BLACK" | "CUSTOM";

export interface PricedVariant {
  kind: VariantKindName;
  priceCentavos: number | null;
  dealerPriceCentavos: number | null;
  isAvailable: boolean;
}

export interface PricingContext {
  /** Logged-in, approved dealer → dealer tier applies */
  isDealer: boolean;
}

/**
 * The unit price a customer pays for a variant, or null when it must be quoted.
 * Dealers get the dealer price when one is set, otherwise the regular price.
 */
export function unitPriceFor(variant: PricedVariant, ctx: PricingContext): number | null {
  if (variant.priceCentavos === null) return null;
  if (ctx.isDealer && variant.dealerPriceCentavos !== null) return variant.dealerPriceCentavos;
  return variant.priceCentavos;
}

export interface PriceRange {
  minCentavos: number;
  maxCentavos: number;
}

/** Lowest and highest orderable price across a product's variants; null → Request a Quote. */
export function priceRange(variants: PricedVariant[], ctx: PricingContext): PriceRange | null {
  const prices = variants
    .filter((v) => v.isAvailable)
    .map((v) => unitPriceFor(v, ctx))
    .filter((p): p is number => p !== null);
  if (prices.length === 0) return null;
  return { minCentavos: Math.min(...prices), maxCentavos: Math.max(...prices) };
}

/** Card label: "₱820", "from ₱550", or null when the product is quote-only. */
export function priceLabel(range: PriceRange | null): string | null {
  if (!range) return null;
  const min = formatPHPCompact(range.minCentavos);
  return range.minCentavos === range.maxCentavos ? min : `from ${min}`;
}
