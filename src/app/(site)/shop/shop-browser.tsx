"use client";

import { Search, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useDeferredValue, useMemo, useState } from "react";

import { ProductCard } from "@/components/product/product-card";
import type { CategorySummary, ProductCard as ProductCardData } from "@/lib/catalog";
import {
  applyFilters,
  AVAILABILITY,
  filtersToParams,
  parseFilters,
  SORTS,
  type ShopFilters,
} from "@/lib/catalog-filter";
import { cn } from "@/lib/utils";

interface ShopBrowserProps {
  products: ProductCardData[];
  categories: CategorySummary[];
}

/**
 * Filters run in the browser, so the URL is updated with the native History API (Next.js keeps
 * useSearchParams in sync). Unlike router.replace this never triggers a navigation, so a late
 * search update can't cancel the customer's click on a product.
 */
function replaceUrl(pathname: string, qs: string) {
  if (window.location.pathname !== pathname) return;
  window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
}

export function ShopBrowser({ products, categories }: ShopBrowserProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filters = useMemo(() => parseFilters(new URLSearchParams(searchParams)), [searchParams]);

  // Search box is local state (instant typing); the URL is kept in step via history.replaceState.
  const [query, setQuery] = useState(filters.q);
  const deferredQuery = useDeferredValue(query);
  const [filtersOpen, setFiltersOpen] = useState(false);

  function update(patch: Partial<ShopFilters>) {
    const next = filtersToParams({ ...filters, q: query, ...patch }).toString();
    replaceUrl(pathname, next);
  }

  const results = useMemo(
    () => applyFilters(products, { ...filters, q: deferredQuery }),
    [products, filters, deferredQuery],
  );
  const activeCategory = categories.find((c) => c.slug === filters.category);
  const hasFilters =
    Boolean(filters.category) ||
    Boolean(query) ||
    filters.availability !== "all" ||
    filters.tdsOnly;

  const sidebar = (
    <div className="space-y-8">
      <fieldset>
        <legend className="text-xs font-semibold tracking-[0.14em] text-ink-500 uppercase">
          Category
        </legend>
        <ul className="mt-3 space-y-0.5">
          <li>
            <FilterButton active={!filters.category} onClick={() => update({ category: null })}>
              All products
              <Count n={products.length} />
            </FilterButton>
          </li>
          {categories.map((c) => (
            <li key={c.slug}>
              <FilterButton
                active={filters.category === c.slug}
                onClick={() => update({ category: c.slug })}
              >
                {c.name}
                <Count n={c.productCount} />
              </FilterButton>
            </li>
          ))}
        </ul>
      </fieldset>

      <fieldset>
        <legend className="text-xs font-semibold tracking-[0.14em] text-ink-500 uppercase">
          Show
        </legend>
        <div className="mt-3 space-y-0.5">
          {(Object.keys(AVAILABILITY) as (keyof typeof AVAILABILITY)[]).map((key) => (
            <FilterButton
              key={key}
              active={filters.availability === key}
              onClick={() => update({ availability: key })}
            >
              {AVAILABILITY[key]}
            </FilterButton>
          ))}
        </div>
        <label className="mt-4 flex cursor-pointer items-center gap-3 px-3 text-sm text-ink-800">
          <input
            type="checkbox"
            checked={filters.tdsOnly}
            onChange={(e) => update({ tdsOnly: e.target.checked })}
            className="size-4 rounded accent-orange-600"
          />
          With technical data sheet
        </label>
      </fieldset>
    </div>
  );

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10 px-4 pt-10 pb-24 sm:px-6 lg:grid-cols-[15rem_minmax(0,1fr)] lg:px-8">
      <aside className="hidden lg:block">
        <div className="sticky top-28">{sidebar}</div>
      </aside>

      <div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <span className="sr-only">Search products</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-ink-500"
              aria-hidden
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                // URL updated synchronously (no timer that could fire mid-navigation)
                setQuery(e.target.value);
                replaceUrl(pathname, filtersToParams({ ...filters, q: e.target.value }).toString());
              }}
              placeholder="Search by name or code, e.g. RP100, epoxy, roof"
              className="h-12 w-full rounded-full border border-sand-300 bg-white pr-4 pl-11 text-sm text-ink-950 shadow-soft outline-none placeholder:text-ink-300 focus:border-orange-500 focus:ring-3 focus:ring-orange-500/20"
            />
          </label>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              aria-expanded={filtersOpen}
              className="inline-flex h-12 items-center gap-2 rounded-full border border-sand-300 bg-white px-5 text-sm font-semibold text-ink-900 lg:hidden"
            >
              <SlidersHorizontal className="size-4" aria-hidden />
              Filters
            </button>
            <label className="relative">
              <span className="sr-only">Sort by</span>
              <select
                value={filters.sort}
                onChange={(e) => update({ sort: e.target.value as ShopFilters["sort"] })}
                className="h-12 appearance-none rounded-full border border-sand-300 bg-white pr-10 pl-5 text-sm font-semibold text-ink-900 outline-none focus:border-orange-500"
              >
                {(Object.keys(SORTS) as (keyof typeof SORTS)[]).map((k) => (
                  <option key={k} value={k}>
                    {SORTS[k]}
                  </option>
                ))}
              </select>
              <span
                aria-hidden
                className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-xs text-ink-500"
              >
                ▾
              </span>
            </label>
          </div>
        </div>

        {filtersOpen && (
          <div className="mt-4 rounded-2xl border border-sand-200 bg-white p-5 lg:hidden">
            {sidebar}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-ink-700" aria-live="polite">
            <span className="font-semibold text-ink-950">{results.length}</span>{" "}
            {results.length === 1 ? "product" : "products"}
            {activeCategory && <> in {activeCategory.name}</>}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                replaceUrl(pathname, "");
              }}
              className="inline-flex items-center gap-1 text-sm font-semibold text-orange-700 hover:underline"
            >
              <X className="size-3.5" aria-hidden />
              Clear filters
            </button>
          )}
        </div>

        {results.length > 0 ? (
          <ProductGrid products={results} />
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-sand-300 bg-white p-10 text-center">
            <p className="font-semibold text-ink-950">No products match your search.</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Try another name or code, or{" "}
              <a href="/request-quote" className="font-semibold text-orange-700 underline">
                ask us for a quotation
              </a>{" "}
              — we manufacture many coatings not listed online.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function ProductGrid({ products }: { products: ProductCardData[] }) {
  return (
    <ul className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {products.map((p) => (
        <li key={p.id} className="flex">
          <ProductCard product={p} className="w-full" />
        </li>
      ))}
    </ul>
  );
}

function FilterButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors",
        active
          ? "bg-ink-900 font-semibold text-white"
          : "text-ink-800 hover:bg-sand-100 hover:text-ink-950",
      )}
    >
      {children}
    </button>
  );
}

function Count({ n }: { n: number }) {
  return <span className="text-xs tabular-nums opacity-60">{n}</span>;
}
