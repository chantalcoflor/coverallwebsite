import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/site/page-header";
import { site } from "@/config/site";
import { storeConfig } from "@/config/store";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description: "Ordering, delivery, payment, custom colors and site inspections at CPPMI.",
  alternates: { canonical: "/faq" },
};

// TODO: client to confirm all answers before go-live.
const faqs: { q: string; a: React.ReactNode }[] = [
  {
    q: "Do I need an account to order?",
    a: "No. Add products to your basket and check out as a guest. We send your order confirmation and updates by email.",
  },
  {
    q: "How do I choose a color?",
    a: "Products with color options show White, Black and Custom color next to the price. Custom color opens a window where you can choose one of our colors, pick any color on the color wheel, or type a color code or notes. Custom colors are confirmed by our team before production. On-screen colors are approximate.",
  },
  {
    q: "Why do prices differ by color?",
    a: "Some pigments cost more than others, so each of our colors has its own price, shown when you choose it. A color that is not on our list (picked on the color wheel or given as a code) is made to order and priced at the product's highest color price.",
  },
  {
    q: "Where do you deliver?",
    a: `We deliver across the Philippines. Delivery fees depend on your area and are shown at checkout; for Visayas and Mindanao we confirm the fee after you order. You can also pick up for free at our plant: ${storeConfig.pickup.address}.`,
  },
  {
    q: "How can I pay?",
    a: "By GCash (send to our GCash number, then upload the screenshot on your order page), by bank-to-bank transfer or deposit (upload your proof of payment on your order page), or cash on delivery in Cavite and Metro Manila. Pick-up orders are paid before collection by GCash or bank transfer.",
  },
  {
    q: "Are prices VAT inclusive?",
    a: "Yes. All prices shown on the website include 12% VAT.",
  },
  {
    q: "Do you offer bulk or project pricing?",
    a: (
      <>
        Yes. For projects and large volumes,{" "}
        <Link href="/request-quote" className="font-semibold text-teal-700 underline">
          request a quote
        </Link>{" "}
        and our sales team will reply with pricing.
      </>
    ),
  },
  {
    q: "Is the site inspection really free?",
    a: (
      <>
        Yes. Our team inspects your site and gives you a quotation for free.{" "}
        <Link href="/book-inspection" className="font-semibold text-teal-700 underline">
          Book an inspection
        </Link>{" "}
        or call {site.contact.telephone.display}.
      </>
    ),
  },
  {
    q: "Where can I find technical specifications?",
    a: (
      <>
        Products with a data sheet have a “Technical Data Sheet” button on their page. You can also
        browse all{" "}
        <Link href="/technical-data-sheets" className="font-semibold text-teal-700 underline">
          technical data sheets
        </Link>
        .
      </>
    ),
  },
  {
    q: "Can I become a COVERALL agent?",
    a: (
      <>
        Yes — it&apos;s free to join. Refer waterproofing projects to us and earn a commission on
        every job that goes ahead; our crews handle the inspection, quotation and application.{" "}
        <Link href="/agents" className="font-semibold text-teal-700 underline">
          Apply to become an agent
        </Link>
        .
      </>
    ),
  },
];

export default function FaqPage() {
  return (
    <>
      <PageHeader eyebrow="Help" title="Frequently asked questions" crumbs={[{ label: "FAQ" }]} />
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="divide-y divide-sand-200 rounded-3xl border border-sand-200 bg-white">
          {faqs.map((f) => (
            <details
              key={f.q}
              className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink-950">
                {f.q}
                <span
                  aria-hidden
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sand-100 text-ink-700 transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <div className="mt-3 leading-relaxed text-ink-700">{f.a}</div>
            </details>
          ))}
        </div>
        <p className="mt-10 text-center text-ink-700">
          Still have a question?{" "}
          <Link href="/contact" className="font-semibold text-teal-700 underline">
            Contact us
          </Link>
          .
        </p>
      </div>
    </>
  );
}
