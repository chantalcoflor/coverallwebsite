import { BadgeCheck, Download, FileText, Layers, ShieldCheck, Truck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { ProductCard } from "@/components/product/product-card";
import {
  ColorChooser,
  CoverageCalculator,
  ProductConfigurator,
  ProductGallery,
  PurchasePanel,
} from "@/components/product/product-configurator";
import { site } from "@/config/site";
import { getProductBySlug, getProductSlugs, getRelatedProducts } from "@/lib/catalog";

export async function generateStaticParams() {
  const slugs = await getProductSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata(props: PageProps<"/shop/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  const title = product.metaTitle ?? [product.code, product.name].filter(Boolean).join(" ");
  const description =
    product.metaDescription ??
    product.shortDescription ??
    `${product.name} by COVERALL — industrial paints and coatings from ${site.legalName}.`;
  return {
    title,
    description,
    alternates: { canonical: `/shop/${product.slug}` },
    openGraph: { title, description, url: `/shop/${product.slug}` },
  };
}

export default function ProductPage(props: PageProps<"/shop/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductDetails params={props.params} />
    </Suspense>
  );
}

async function ProductDetails({ params }: Pick<PageProps<"/shop/[slug]">, "params">) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  const related = await getRelatedProducts(product.category.slug, product.slug, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.code ?? undefined,
    category: product.category.name,
    description: product.shortDescription ?? undefined,
    brand: { "@type": "Brand", name: "COVERALL" },
    manufacturer: { "@type": "Organization", name: site.legalName },
    ...(product.minPriceCentavos !== null && {
      offers: {
        "@type": "AggregateOffer",
        priceCurrency: "PHP",
        lowPrice: (product.minPriceCentavos / 100).toFixed(2),
        highPrice: (Math.max(...product.variants.map((v) => v.priceCentavos ?? 0)) / 100).toFixed(
          2,
        ),
        availability: product.isAvailable
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      },
    }),
  };

  return (
    <>
      <script
        type="application/ld+json"

        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="mx-auto max-w-7xl px-4 pt-[calc(var(--nav-space)+1.5rem)] pb-16 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-8">
          <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-ink-500">
            <li>
              <Link href="/" className="hover:underline">
                Home
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link href="/shop" className="hover:underline">
                Products
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link href={`/shop?category=${product.category.slug}`} className="hover:underline">
                {product.category.name}
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-ink-900">
              {product.name}
            </li>
          </ol>
        </nav>

        <ProductConfigurator
          product={{
            id: product.id,
            slug: product.slug,
            code: product.code,
            name: product.name,
            unit: product.unit,
            imageUrl: product.imageUrl,
            isQuoteOnly: product.isQuoteOnly,
            isAvailable: product.isAvailable,
            hasColorSwatches: product.hasColorSwatches,
            coverageSqmPerUnit: product.coverageSqmPerUnit,
            variants: product.variants,
            colors: product.colors,
          }}
        >
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <ProductGallery />
            </div>

            <div className="space-y-6">
              <div>
                <p className="eyebrow text-teal-700">
                  {product.code ?? "COVERALL"} · {product.category.name}
                </p>
                <h1 className="mt-3 text-3xl leading-tight font-extrabold text-ink-950 sm:text-4xl">
                  {product.name}
                </h1>
                {product.shortDescription && (
                  <p className="mt-4 text-base leading-relaxed text-ink-700">
                    {product.shortDescription}
                  </p>
                )}
              </div>

              <ColorChooser />

              {product.tdsUrl && (
                <div>
                  <a
                    href={product.tdsUrl}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-700 ring-1 ring-orange-200 transition-colors hover:bg-orange-100"
                  >
                    <FileText className="size-4" aria-hidden />
                    View Technical Data Sheet
                  </a>
                </div>
              )}

              <PurchasePanel />
              <CoverageCalculator />

              {(product.tdsUrl || product.sdsUrl) && (
                <section className="rounded-2xl border border-sand-200 bg-white p-6">
                  <h2 className="text-base font-bold text-ink-950">Product documents</h2>
                  <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                    {product.tdsUrl && (
                      <DocLink href={product.tdsUrl} label="Technical Data Sheet" />
                    )}
                    {product.sdsUrl && <DocLink href={product.sdsUrl} label="Safety Data Sheet" />}
                  </ul>
                </section>
              )}

              {product.systems.length > 0 && (
                <section className="rounded-2xl bg-ink-900 p-6 text-white">
                  <h2 className="flex items-center gap-2 text-base font-bold">
                    <Layers className="size-4 text-orange-400" aria-hidden />
                    Part of a recommended system
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm">
                    {product.systems.map((s) => (
                      <li key={s.surface}>
                        <Link
                          href={`/paint-systems#${s.surface}`}
                          className="text-ink-100 underline-offset-4 hover:text-white hover:underline"
                        >
                          {s.title} →
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <ul className="grid gap-3 text-sm text-ink-800 sm:grid-cols-3">
                <Assurance icon={ShieldCheck} text="Made by CPPMI in Naic, Cavite" />
                <Assurance icon={Truck} text="Delivery or free plant pick-up" />
                <Assurance icon={BadgeCheck} text="Free site inspection for projects" />
              </ul>

              {product.description && (
                <section>
                  <h2 className="text-lg font-bold text-ink-950">About this product</h2>
                  <p className="mt-3 leading-relaxed whitespace-pre-line text-ink-700">
                    {product.description}
                  </p>
                </section>
              )}
            </div>
          </div>
        </ProductConfigurator>

        {related.length > 0 && (
          <section className="mt-16">
            <h2 className="text-2xl font-extrabold text-ink-950">
              More in {product.category.name}
            </h2>
            <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((p) => (
                <li key={p.id} className="flex">
                  <ProductCard product={p} className="w-full" />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}

function DocLink({ href, label }: { href: string; label: string }) {
  return (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noopener"
        className="group flex items-center gap-3 rounded-xl border border-sand-200 p-3 transition-colors hover:border-orange-500 hover:bg-orange-50"
      >
        <span className="flex size-10 items-center justify-center rounded-lg bg-orange-50 text-orange-700 group-hover:bg-white">
          <FileText className="size-5" aria-hidden />
        </span>
        <span className="flex-1">
          <span className="block text-sm font-semibold text-ink-950">{label}</span>
          <span className="block text-xs text-muted-foreground">PDF · opens in a new tab</span>
        </span>
        <Download className="size-4 text-ink-500" aria-hidden />
      </a>
    </li>
  );
}

function Assurance({ icon: Icon, text }: { icon: typeof Truck; text: string }) {
  return (
    <li className="flex items-center gap-2.5 rounded-xl bg-sand-100/70 px-3 py-3">
      <Icon className="size-4 shrink-0 text-orange-700" aria-hidden />
      {text}
    </li>
  );
}

function ProductSkeleton() {
  return (
    <div className="mx-auto grid max-w-7xl animate-pulse gap-10 px-4 pt-[calc(var(--nav-space)+1.5rem)] pb-16 sm:px-6 lg:grid-cols-2 lg:px-8">
      <div className="aspect-square rounded-3xl bg-sand-100" />
      <div className="space-y-4">
        <div className="h-4 w-40 rounded bg-sand-200" />
        <div className="h-10 w-3/4 rounded bg-sand-200" />
        <div className="h-20 rounded bg-sand-100" />
        <div className="h-40 rounded-2xl bg-sand-100" />
      </div>
    </div>
  );
}
