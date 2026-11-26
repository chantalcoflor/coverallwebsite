import { Handshake, Megaphone, Package, Wrench } from "lucide-react";
import type { Metadata } from "next";

import { ContactAside } from "@/components/forms/contact-aside";
import { PageHeader } from "@/components/site/page-header";

import { DealerForm } from "./dealer-form";

export const metadata: Metadata = {
  title: "Become a COVERALL Dealer",
  description:
    "Hardware stores, contractors and distributors: apply to carry COVERALL paints, coatings and waterproofing products.",
  alternates: { canonical: "/dealers" },
};

// TODO: client to confirm the dealer benefits listed here.
const benefits = [
  {
    icon: Package,
    title: "Factory-direct supply",
    body: "Buy straight from the manufacturer in Naic, Cavite.",
  },
  {
    icon: Handshake,
    title: "Dealer pricing",
    body: "Pricing for approved dealers, agreed with our sales team.",
  },
  {
    icon: Wrench,
    title: "Technical support",
    body: "Product training and help with coating systems.",
  },
  {
    icon: Megaphone,
    title: "Brand materials",
    body: "Data sheets and product information for your customers.",
  },
];

export default function DealersPage() {
  return (
    <>
      <PageHeader
        tone="ink"
        compact
        eyebrow="Dealer program"
        title={
          <>
            Carry <span className="accent-serif text-orange-400">COVERALL</span> in your store
          </>
        }
        intro="We partner with hardware stores, contractors and distributors across the Philippines."
        crumbs={[{ label: "Dealers" }]}
      />
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 lg:px-8">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map(({ icon: Icon, title, body }) => (
            <li key={title} className="rounded-3xl border border-sand-200 bg-white p-6">
              <Icon className="size-5 text-orange-700" aria-hidden />
              <h2 className="mt-4 font-bold text-ink-950">{title}</h2>
              <p className="mt-1 text-sm text-ink-700">{body}</p>
            </li>
          ))}
        </ul>
      </section>
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:px-8">
        <DealerForm />
        <ContactAside />
      </div>
    </>
  );
}
