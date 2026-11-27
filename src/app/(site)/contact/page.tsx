import type { Metadata } from "next";

import { ContactAside } from "@/components/forms/contact-aside";
import { PageHeader } from "@/components/site/page-header";
import { site } from "@/config/site";

import { ContactForm } from "./contact-form";

export const metadata: Metadata = {
  title: "Contact Us",
  description: `Call ${site.contact.telephone.display}, email ${site.contact.email} or visit our plant in Naic, Cavite.`,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const map = `https://www.google.com/maps?q=${encodeURIComponent(site.mapQuery)}&output=embed`;
  return (
    <>
      <PageHeader
        compact
        eyebrow="Contact"
        title={
          <>
            We&apos;re here to <span className="accent-serif text-orange-700">help</span>
          </>
        }
        intro="Questions about a product, an order or a project? Send us a message below or give us a call — we usually reply within one business day."
        crumbs={[{ label: "Contact" }]}
      />
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:px-8">
        <ContactForm />
        <ContactAside />
      </div>
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-sand-200 bg-white shadow-soft">
          <iframe
            title={`Map to ${site.legalName}`}
            src={map}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="h-[22rem] w-full border-0"
          />
        </div>
      </section>
    </>
  );
}
