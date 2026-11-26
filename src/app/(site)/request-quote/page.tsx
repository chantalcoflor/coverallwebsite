import { BadgePercent, Truck, Users } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { ContactAside } from "@/components/forms/contact-aside";
import { PageHeader } from "@/components/site/page-header";
import { getProductCards } from "@/lib/catalog";

import { QuoteForm } from "./quote-form";

export const metadata: Metadata = {
  title: "Request a Quotation",
  description:
    "Get bulk and project pricing for COVERALL paints, coatings and waterproofing products directly from the manufacturer.",
  alternates: { canonical: "/request-quote" },
};

const perks = [
  { icon: BadgePercent, text: "Volume and project pricing" },
  { icon: Truck, text: "Delivery anywhere in the Philippines" },
  { icon: Users, text: "Technical advice from our team" },
];

export default async function RequestQuotePage() {
  const products = (await getProductCards()).map((p) => ({
    slug: p.slug,
    label: [p.code, p.name].filter(Boolean).join(" — "),
  }));

  return (
    <>
      <PageHeader
        tone="ink"
        compact
        eyebrow="Quotation"
        title={
          <>
            Get a quote, <span className="accent-serif text-orange-400">factory-direct</span>
          </>
        }
        intro="List the products and quantities you need. We'll reply with pricing, availability and delivery."
        crumbs={[{ label: "Request a Quote" }]}
      />
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:px-8">
        {/* Reads ?product= to pre-fill, so it renders on the client */}
        <Suspense fallback={<div className="h-[40rem] animate-pulse rounded-3xl bg-white" />}>
          <QuoteForm products={products} />
        </Suspense>
        <ContactAside>
          <ul className="space-y-3 rounded-3xl border border-sand-200 bg-white p-7 text-sm text-ink-800">
            {perks.map(({ icon: Icon, text }) => (
              <li key={text} className="flex gap-3">
                <Icon className="size-4 shrink-0 text-orange-700" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </ContactAside>
      </div>
    </>
  );
}
