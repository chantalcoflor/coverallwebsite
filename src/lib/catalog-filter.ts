/**
 * Shop filtering/sorting (pure — runs in the browser and in tests).
 */
import type { ProductCard } from "./catalog";

export const SORTS = {
  featured: "Recommended",
  "name-asc": "Name (A–Z)",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
} as const;
export type SortKey = keyof typeof SORTS;

export const AVAILABILITY = {
  all: "All products",
  online: "Buy online",
  quote: "Request a quote",
} as const;
export type AvailabilityKey = keyof typeof AVAILABILITY;

export interface ShopFilters {
  category: string | null;
  q: string;
  sort: SortKey;
  availability: AvailabilityKey;
  tdsOnly: boolean;
}

export function parseFilters(params: URLSearchParams): ShopFilters {
  const sort = params.get("sort");
  const availability = params.get("show");
  return {
    category: params.get("category") || null,
    q: (params.get("q") ?? "").slice(0, 80),
    sort: sort && sort in SORTS ? (sort as SortKey) : "featured",
    availability:
      availability && availability in AVAILABILITY ? (availability as AvailabilityKey) : "all",
    tdsOnly: params.get("tds") === "1",
  };
}

export function filtersToParams(f: ShopFilters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.category) p.set("category", f.category);
  if (f.q.trim()) p.set("q", f.q.trim());
  if (f.sort !== "featured") p.set("sort", f.sort);
  if (f.availability !== "all") p.set("show", f.availability);
  if (f.tdsOnly) p.set("tds", "1");
  return p;
}

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Matches every search word against name, code (with or without "C-"), category and blurb. */
export function matchesQuery(p: ProductCard, q: string): boolean {
  const words = fold(q).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const code = p.code ?? "";
  const haystack = fold(
    [
      p.name,
      code,
      code.replace(/^C-/, ""),
      code.replace(/[\s-]/g, ""),
      p.category.name,
      p.shortDescription ?? "",
    ].join(" "),
  );
  return words.every((w) => haystack.includes(w));
}

export function applyFilters(products: ProductCard[], f: ShopFilters): ProductCard[] {
  const list = products.filter(
    (p) =>
      (!f.category || p.category.slug === f.category) &&
      (f.availability === "all" ||
        (f.availability === "online" ? !p.isQuoteOnly : p.isQuoteOnly)) &&
      (!f.tdsOnly || p.hasTds) &&
      matchesQuery(p, f.q),
  );

  const byPrice = (dir: 1 | -1) => (a: ProductCard, b: ProductCard) => {
    // Quote-only items always sink to the end
    if (a.minPriceCentavos === null) return b.minPriceCentavos === null ? 0 : 1;
    if (b.minPriceCentavos === null) return -1;
    return (a.minPriceCentavos - b.minPriceCentavos) * dir;
  };

  switch (f.sort) {
    case "name-asc":
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    case "price-asc":
      return [...list].sort(byPrice(1));
    case "price-desc":
      return [...list].sort(byPrice(-1));
    default:
      // Catalog order, but orderable items before quote-only ones within the list
      return [...list].sort(
        (a, b) =>
          Number(a.isQuoteOnly) - Number(b.isQuoteOnly) ||
          Number(b.isFeatured) - Number(a.isFeatured),
      );
  }
}
