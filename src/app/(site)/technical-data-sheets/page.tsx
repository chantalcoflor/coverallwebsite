import { Download, Eye, FileText } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { PageHeader } from "@/components/site/page-header";
import { technicalDataSheets } from "@/data/technical-data-sheets";
import { getProductCards, type ProductCard } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Technical Data Sheets",
  description:
    "Download COVERALL technical data sheets (TDS): uses, surface preparation, application, coverage and specifications.",
  alternates: { canonical: "/technical-data-sheets" },
};

export default async function TechnicalDataSheetsPage() {
  const products = await getProductCards();
  const byUrl = new Map<string, ProductCard[]>();
  for (const p of products) {
    if (!p.tdsUrl) continue;
    byUrl.set(p.tdsUrl, [...(byUrl.get(p.tdsUrl) ?? []), p]);
  }
  const sheets = technicalDataSheets
    .map((t) => {
      const href = `/docs/tds/${t.file}`;
      return { ...t, href, products: byUrl.get(href) ?? [] };
    })
    .filter((s) => s.products.length > 0)
    .sort((a, b) => a.sheetCode.localeCompare(b.sheetCode, "en", { numeric: true }));

  return (
    <>
      <PageHeader
        compact
        eyebrow="Resources"
        title={
          <>
            Technical <span className="accent-serif text-orange-700">data sheets</span>
          </>
        }
        intro={`${sheets.length} data sheets covering uses, surface preparation, application and specifications. View in your browser or download the PDF.`}
        crumbs={[{ label: "Technical Data Sheets" }]}
      />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sheets.map((s) => {
            const image = s.products.find((p) => p.imageUrl)?.imageUrl;
            return (
              <li
                key={s.file}
                className="flex gap-4 rounded-2xl border border-sand-200 bg-white p-4 shadow-soft"
              >
                <div className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-[radial-gradient(ellipse_at_50%_40%,#ffffff_0%,#f4f4f2_80%)]">
                  {image ? (
                    <Image src={image} alt="" fill sizes="96px" className="object-contain p-2" />
                  ) : (
                    <FileText
                      className="absolute inset-0 m-auto size-8 text-orange-700"
                      aria-hidden
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-orange-700">COVERALL {s.sheetCode}</p>
                  <h2 className="font-semibold text-ink-950">{s.sheetTitle}</h2>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {s.products.map((p, i) => (
                      <span key={p.slug}>
                        {i > 0 && ", "}
                        <Link
                          href={`/shop/${p.slug}`}
                          className="hover:text-ink-900 hover:underline"
                        >
                          {p.code ?? p.name}
                        </Link>
                      </span>
                    ))}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <a
                      href={s.href}
                      target="_blank"
                      rel="noopener"
                      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-ink-900 px-3 text-xs font-semibold text-white hover:bg-ink-800"
                    >
                      <Eye className="size-3.5" aria-hidden /> View
                    </a>
                    <a
                      href={s.href}
                      download
                      className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-ink-900 ring-1 ring-sand-300 hover:bg-sand-100"
                    >
                      <Download className="size-3.5" aria-hidden /> PDF
                    </a>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-10 text-sm text-muted-foreground">
          Need a sheet that isn&apos;t listed, or a Safety Data Sheet?{" "}
          <Link href="/contact" className="font-semibold text-orange-700 underline">
            Contact us
          </Link>
          .
        </p>
      </div>
    </>
  );
}
