import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/site/page-header";
import { getCategories, getProductCards } from "@/lib/catalog";

import { ProductGrid, ShopBrowser } from "./shop-browser";

export const metadata: Metadata = {
  title: "Shop Paints & Coatings",
  description:
    "Buy COVERALL latex paints, waterproofing, epoxy primers, polyurethane topcoats, high-temperature coatings and more — direct from the manufacturer in Naic, Cavite.",
  alternates: { canonical: "/shop" },
};

export default async function ShopPage() {
  const [products, categories] = await Promise.all([getProductCards(), getCategories()]);

  return (
    <>
      <PageHeader
        compact
        title={
          <>
            Paints &amp; coatings,{" "}
            <span className="accent-serif text-orange-700">factory-direct</span>
          </>
        }
        intro="Order COVERALL products online for delivery or free pick-up at our Naic plant. Prices include VAT. Need volume or project pricing? Request a quote."
        crumbs={[{ label: "Products" }]}
      />
      {/* Filters read the URL, so they render on the client; the full catalog is the fallback. */}
      <Suspense
        fallback={
          <div className="mx-auto max-w-7xl px-4 pt-10 pb-24 sm:px-6 lg:px-8">
            <ProductGrid products={products} />
          </div>
        }
      >
        <ShopBrowser products={products} categories={categories} />
      </Suspense>
    </>
  );
}
