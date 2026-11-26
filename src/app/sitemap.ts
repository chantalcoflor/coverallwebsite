import type { MetadataRoute } from "next";

import { legalNav, mainNav, secondaryNav } from "@/config/nav";
import { site } from "@/config/site";
import { getProductSlugs } from "@/lib/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["/", "/book-inspection", ...mainNav, ...secondaryNav, ...legalNav].map((p) =>
    typeof p === "string" ? p : p.href,
  );
  const slugs = await getProductSlugs();
  return [
    ...[...new Set(pages)].map((path) => ({
      url: `${site.url}${path === "/" ? "" : path}`,
      changeFrequency: "weekly" as const,
      priority: path === "/" ? 1 : path === "/shop" ? 0.9 : 0.6,
    })),
    ...slugs.map((slug) => ({
      url: `${site.url}/shop/${slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
