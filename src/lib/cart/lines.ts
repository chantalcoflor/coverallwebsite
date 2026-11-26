/**
 * Pure cart-line logic (shared by the Zustand store and tests).
 * Prices here are DISPLAY ONLY — the server recalculates every price at checkout.
 */
import type { VariantKindName } from "@/lib/pricing";

export const MAX_LINE_QUANTITY = 999;
export const MAX_CART_LINES = 50;

export interface CartLine {
  /** Stable identity: same product in a different color is a different line */
  lineId: string;
  productId: string;
  variantId: string;
  slug: string;
  code: string | null;
  name: string;
  unit: string;
  /** Product photo (null → drawn can/sack) */
  imageUrl?: string | null;
  variantKind: VariantKindName;
  variantName: string;
  /** "White", "Black", a named factory color, or null for non-swatch products */
  colorName: string | null;
  colorHex: string | null;
  /** Free-text color code typed under "Other / color code" */
  customColorCode: string | null;
  unitPriceCentavos: number;
  quantity: number;
}

export type NewCartLine = Omit<CartLine, "lineId" | "quantity">;

const norm = (s: string | null) => (s ?? "").trim().replace(/\s+/g, " ").toLowerCase();

export function lineIdFor(line: Pick<CartLine, "variantId" | "colorName" | "customColorCode">) {
  return [line.variantId, norm(line.colorName), norm(line.customColorCode)].join("|");
}

export function clampQuantity(qty: number): number {
  if (!Number.isFinite(qty)) return 1;
  return Math.min(MAX_LINE_QUANTITY, Math.max(1, Math.floor(qty)));
}

/** Adds a line, merging quantities when the same product + color is already in the cart. */
export function addLine(lines: CartLine[], item: NewCartLine, quantity: number): CartLine[] {
  const lineId = lineIdFor(item);
  const existing = lines.find((l) => l.lineId === lineId);
  if (existing) {
    return lines.map((l) =>
      l.lineId === lineId ? { ...l, ...item, quantity: clampQuantity(l.quantity + quantity) } : l,
    );
  }
  if (lines.length >= MAX_CART_LINES) return lines;
  return [...lines, { ...item, lineId, quantity: clampQuantity(quantity) }];
}

export function setLineQuantity(lines: CartLine[], lineId: string, quantity: number): CartLine[] {
  return lines.map((l) => (l.lineId === lineId ? { ...l, quantity: clampQuantity(quantity) } : l));
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((n, l) => n + l.quantity, 0);
}

export function cartSubtotal(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.unitPriceCentavos * l.quantity, 0);
}
