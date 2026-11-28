import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { db } from "@/lib/db";
import { priceLabel, priceRange, type VariantKindName } from "@/lib/pricing";

/**
 * Catalog reads for the storefront. Every function is cached ("use cache") so pages
 * prerender into the static shell; call `revalidateTag("catalog")` after edits.
 * Prices are computed for the public (non-dealer) tier — the site has no logins.
 */
const PUBLIC = { isDealer: false } as const;

export interface CategorySummary {
  slug: string;
  name: string;
  description: string | null;
  productCount: number;
}

export interface ProductCard {
  id: string;
  slug: string;
  code: string | null;
  name: string;
  unit: string;
  shortDescription: string | null;
  category: { slug: string; name: string };
  isQuoteOnly: boolean;
  isAvailable: boolean;
  isFeatured: boolean;
  hasColorSwatches: boolean;
  hasTds: boolean;
  tdsUrl: string | null;
  colorCount: number;
  /** Lowest orderable price, centavos. null → Request a Quote */
  minPriceCentavos: number | null;
  /** "₱820", "from ₱550", or null */
  priceLabel: string | null;
  imageUrl: string | null;
  sortOrder: number;
}

export interface ProductVariantDetail {
  id: string;
  kind: VariantKindName;
  name: string;
  sku: string;
  unit: string;
  priceCentavos: number | null;
  isAvailable: boolean;
}

export interface PaintSystemSummary {
  id: string;
  surface: string;
  title: string;
  description: string | null;
  steps: {
    role: string;
    coats: number | null;
    note: string | null;
    product: { slug: string; code: string | null; name: string; unit: string };
  }[];
}

export interface ProductDetail extends ProductCard {
  description: string | null;
  bulkPricingAvailable: boolean;
  coverageSqmPerUnit: number | null;
  sdsUrl: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  variants: ProductVariantDetail[];
  /** priceCentavos: the color's own price; null → the Custom Color variant price */
  colors: { name: string; hex: string; priceCentavos: number | null }[];
  images: { url: string; alt: string }[];
  systems: { surface: string; title: string }[];
}

const cardSelect = {
  id: true,
  slug: true,
  code: true,
  name: true,
  unit: true,
  shortDescription: true,
  isQuoteOnly: true,
  isAvailable: true,
  isFeatured: true,
  hasColorSwatches: true,
  tdsUrl: true,
  sortOrder: true,
  category: { select: { slug: true, name: true } },
  variants: {
    orderBy: { sortOrder: "asc" },
    select: { kind: true, priceCentavos: true, dealerPriceCentavos: true, isAvailable: true },
  },
  images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
  _count: { select: { colors: { where: { isActive: true } } } },
  // Per-color prices widen the "from ₱…" range on cards
  colors: { where: { isActive: true }, select: { priceCentavos: true } },
} as const;

type CardRow = {
  id: string;
  slug: string;
  code: string | null;
  name: string;
  unit: string;
  shortDescription: string | null;
  isQuoteOnly: boolean;
  isAvailable: boolean;
  isFeatured: boolean;
  hasColorSwatches: boolean;
  tdsUrl: string | null;
  sortOrder: number;
  category: { slug: string; name: string };
  variants: {
    kind: VariantKindName;
    priceCentavos: number | null;
    dealerPriceCentavos: number | null;
    isAvailable: boolean;
  }[];
  images: { url: string }[];
  _count: { colors: number };
  colors: { priceCentavos: number | null }[];
};

function toCard(p: CardRow): ProductCard {
  // A named color with its own price is sold as the Custom Color variant at that price
  const custom = p.variants.find((v) => v.kind === "CUSTOM");
  const colorOffers = custom
    ? p.colors
        .filter((c) => c.priceCentavos !== null)
        .map((c) => ({ ...custom, priceCentavos: c.priceCentavos, dealerPriceCentavos: null }))
    : [];
  const range = p.isQuoteOnly ? null : priceRange([...p.variants, ...colorOffers], PUBLIC);
  return {
    id: p.id,
    slug: p.slug,
    code: p.code,
    name: p.name,
    unit: p.unit,
    shortDescription: p.shortDescription,
    category: p.category,
    isQuoteOnly: p.isQuoteOnly || range === null,
    isAvailable: p.isAvailable,
    isFeatured: p.isFeatured,
    hasColorSwatches: p.hasColorSwatches,
    hasTds: Boolean(p.tdsUrl),
    tdsUrl: p.tdsUrl,
    colorCount: p._count.colors,
    minPriceCentavos: range?.minCentavos ?? null,
    priceLabel: priceLabel(range),
    imageUrl: p.images[0]?.url ?? null,
    sortOrder: p.sortOrder,
  };
}

export async function getCategories(): Promise<CategorySummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const rows = await db.category.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: {
      slug: true,
      name: true,
      description: true,
      _count: { select: { products: { where: { isActive: true } } } },
    },
  });
  return rows.map((c) => ({
    slug: c.slug,
    name: c.name,
    description: c.description,
    productCount: c._count.products,
  }));
}

export async function getProductCards(): Promise<ProductCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const rows = await db.product.findMany({
    where: { isActive: true, category: { isActive: true } },
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
    select: cardSelect,
  });
  return rows.map(toCard);
}

export async function getFeaturedProducts(limit = 8): Promise<ProductCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const all = await getProductCards();
  return all.filter((p) => p.isFeatured && !p.isQuoteOnly).slice(0, limit);
}

export async function getProductSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const rows = await db.product.findMany({ where: { isActive: true }, select: { slug: true } });
  return rows.map((r) => r.slug);
}

export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", `product:${slug}`);

  const p = await db.product.findFirst({
    where: { slug, isActive: true },
    select: {
      ...cardSelect,
      description: true,
      bulkPricingAvailable: true,
      coverageSqmPerUnit: true,
      sdsUrl: true,
      metaTitle: true,
      metaDescription: true,
      variants: {
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          kind: true,
          name: true,
          sku: true,
          unit: true,
          priceCentavos: true,
          dealerPriceCentavos: true,
          isAvailable: true,
        },
      },
      colors: {
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { name: true, hex: true, priceCentavos: true },
      },
      images: { orderBy: { sortOrder: "asc" }, select: { url: true, alt: true } },
      paintSystemSteps: {
        where: { paintSystem: { isActive: true } },
        select: { paintSystem: { select: { surface: true, title: true } } },
      },
    },
  });
  if (!p) return null;

  const card = toCard(p);
  return {
    ...card,
    description: p.description,
    bulkPricingAvailable: p.bulkPricingAvailable,
    coverageSqmPerUnit: p.coverageSqmPerUnit,
    sdsUrl: p.sdsUrl,
    metaTitle: p.metaTitle,
    metaDescription: p.metaDescription,
    variants: p.variants.map((v) => ({
      id: v.id,
      kind: v.kind,
      name: v.name,
      sku: v.sku,
      unit: v.unit ?? p.unit,
      priceCentavos: v.priceCentavos,
      isAvailable: v.isAvailable && p.isAvailable,
    })),
    colors: p.colors,
    images: p.images,
    systems: [
      ...new Map(
        p.paintSystemSteps.map((s) => [s.paintSystem.surface, s.paintSystem] as const),
      ).values(),
    ],
  };
}

export async function getRelatedProducts(
  categorySlug: string,
  excludeSlug: string,
  limit = 4,
): Promise<ProductCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const all = await getProductCards();
  return all
    .filter((p) => p.category.slug === categorySlug && p.slug !== excludeSlug)
    .sort((a, b) => Number(a.isQuoteOnly) - Number(b.isQuoteOnly))
    .slice(0, limit);
}

export async function getPaintSystems(): Promise<PaintSystemSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const rows = await db.paintSystem.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      surface: true,
      title: true,
      description: true,
      steps: {
        orderBy: { sortOrder: "asc" },
        select: {
          role: true,
          coats: true,
          note: true,
          product: { select: { slug: true, code: true, name: true, unit: true } },
        },
      },
    },
  });
  return rows;
}
