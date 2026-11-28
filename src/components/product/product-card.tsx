import { ArrowRight, FileText } from "lucide-react";
import Link from "next/link";

import type { ProductCard as ProductCardData } from "@/lib/catalog";
import { cn } from "@/lib/utils";

import { ProductVisual } from "./product-visual";

/**
 * Shop grid card. Plain component: safe in both server and client trees.
 * The whole card links to the product (stretched link); the data-sheet link sits above it.
 */
export function ProductCard({
  product,
  className,
}: {
  product: ProductCardData;
  className?: string;
}) {
  const cta = product.isQuoteOnly
    ? "Request a quote"
    : product.hasColorSwatches
      ? "Choose color"
      : "Add to basket";

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-soft transition-all duration-300 focus-within:ring-3 focus-within:ring-ring/50 hover:-translate-y-0.5 hover:border-sand-300 hover:shadow-lift",
        className,
      )}
    >
      <div className="relative overflow-hidden">
        <ProductVisual
          code={product.code}
          name={product.name}
          unit={product.unit}
          imageUrl={product.imageUrl}
          className="aspect-square transition-transform duration-500 group-hover:scale-[1.04]"
          sizes="(min-width: 1280px) 22vw, (min-width: 640px) 45vw, 100vw"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {product.isFeatured && !product.isQuoteOnly && (
            <span className="rounded-full bg-orange-500 px-2.5 py-1 text-[0.7rem] font-bold text-ink-950">
              Popular
            </span>
          )}
          {product.isQuoteOnly && (
            <span className="rounded-full bg-ink-900 px-2.5 py-1 text-[0.7rem] font-semibold text-white">
              Price on request
            </span>
          )}
          {!product.isAvailable && (
            <span className="rounded-full bg-white px-2.5 py-1 text-[0.7rem] font-semibold text-ink-700 ring-1 ring-sand-200">
              Unavailable
            </span>
          )}
        </div>
        {product.hasColorSwatches && (
          <span
            className="absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full bg-white/90 py-1 pr-2.5 pl-1 text-[0.7rem] font-semibold text-ink-800 shadow-soft backdrop-blur"
            title="White, Black or a custom color"
          >
            <span className="flex -space-x-1.5" aria-hidden>
              <span className="size-4 rounded-full bg-[#f7f6f2] ring-1 ring-black/15" />
              <span className="size-4 rounded-full bg-[#1d1f20] ring-1 ring-white" />
              <span className="size-4 rounded-full bg-[conic-gradient(#e63946,#ff9933,#f4d35e,#2a9d8f,#3a6ea5,#7b2cbf,#e63946)] ring-1 ring-white" />
            </span>
            {/* No count: the color picker allows any color */}
            Choose any color
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 border-t border-sand-100 p-5">
        <p className="text-xs font-semibold tracking-wide text-teal-700">
          {product.code ?? product.category.name}
        </p>
        <h3 className="text-base leading-snug font-semibold text-ink-950">
          <Link
            href={`/shop/${product.slug}`}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            {product.name}
          </Link>
        </h3>
        {product.shortDescription && (
          <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {product.shortDescription}
          </p>
        )}

        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-3">
            {product.priceLabel ? (
              <div>
                <p className="text-xl font-extrabold text-ink-950">{product.priceLabel}</p>
                <p className="text-xs text-muted-foreground">per {product.unit} · VAT incl.</p>
              </div>
            ) : (
              <p className="text-sm font-semibold text-ink-900">Bulk &amp; project pricing</p>
            )}
            {product.tdsUrl && (
              <a
                href={product.tdsUrl}
                target="_blank"
                rel="noopener"
                className="relative z-10 inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-ink-700 ring-1 ring-sand-300 transition-colors hover:bg-orange-50 hover:text-orange-700 hover:ring-orange-300"
                aria-label={`${product.name} technical data sheet (PDF)`}
              >
                <FileText className="size-3.5" aria-hidden />
                Data sheet
              </a>
            )}
          </div>
          <span
            aria-hidden
            className={cn(
              "mt-4 flex h-10 items-center justify-center gap-1.5 rounded-full text-sm font-semibold transition-colors",
              product.isQuoteOnly
                ? "bg-sand-100 text-ink-900 group-hover:bg-ink-900 group-hover:text-white"
                : "bg-ink-900 text-white group-hover:bg-orange-500 group-hover:text-ink-950",
            )}
          >
            {cta}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </article>
  );
}
