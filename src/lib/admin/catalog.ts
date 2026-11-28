import "server-only";

import { revalidateTag } from "next/cache";

import { site } from "@/config/site";
import type { Prisma } from "@/generated/prisma/client";

export const productAdminInclude = {
  category: { select: { slug: true, name: true } },
  variants: { orderBy: { sortOrder: "asc" } },
  colors: { orderBy: [{ sortOrder: "asc" }, { name: "asc" }] },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof productAdminInclude }>;

export function serializeProduct(p: ProductRow) {
  return {
    id: p.id,
    slug: p.slug,
    code: p.code,
    name: p.name,
    category: p.category,
    unit: p.unit,
    shortDescription: p.shortDescription,
    description: p.description,
    isActive: p.isActive,
    isAvailable: p.isAvailable,
    isFeatured: p.isFeatured,
    isQuoteOnly: p.isQuoteOnly,
    hasColorSwatches: p.hasColorSwatches,
    coverageSqmPerUnit: p.coverageSqmPerUnit,
    tdsUrl: p.tdsUrl ? `${site.url}${p.tdsUrl}` : null,
    sdsUrl: p.sdsUrl,
    variants: p.variants.map((v) => ({
      sku: v.sku,
      kind: v.kind,
      name: v.name,
      unit: v.unit ?? p.unit,
      priceCentavos: v.priceCentavos,
      dealerPriceCentavos: v.dealerPriceCentavos,
      isAvailable: v.isAvailable,
    })),
    colors: p.colors.map((c) => ({
      name: c.name,
      hex: c.hex,
      priceCentavos: c.priceCentavos,
      isActive: c.isActive,
      sortOrder: c.sortOrder,
    })),
    url: `${site.url}/shop/${p.slug}`,
    updatedAt: p.updatedAt.toISOString(),
  };
}

/** Make shop pages show the change on the next request (no stale prices). */
export function refreshCatalog(slug?: string): void {
  revalidateTag("catalog", { expire: 0 });
  if (slug) revalidateTag(`product:${slug}`, { expire: 0 });
}
