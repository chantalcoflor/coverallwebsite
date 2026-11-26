import { CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";

import { ContactAside } from "@/components/forms/contact-aside";
import { PageHeader } from "@/components/site/page-header";

import { InspectionForm } from "./inspection-form";

export const metadata: Metadata = {
  title: "Book a Free Site Inspection",
  description:
    "Book a free site inspection from CPPMI for waterproofing, protective coatings, epoxy floors and tank lining. We assess your site and quote for free.",
  alternates: { canonical: "/book-inspection" },
};

const included = [
  "On-site assessment by our technical team",
  "Recommended COVERALL coating system",
  "Written quotation for materials and application",
  "No obligation — completely free",
];

export default function BookInspectionPage() {
  return (
    <>
      <PageHeader
        tone="ink"
        compact
        eyebrow="Free site inspection"
        title={
          <>
            Let&apos;s look at your site —{" "}
            <span className="accent-serif text-orange-400">for free</span>
          </>
        }
        intro="Tell us about your project. We'll schedule a visit, recommend the right system and send you a quotation."
        crumbs={[{ label: "Book Inspection" }]}
      />
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:px-8">
        <InspectionForm />
        <ContactAside>
          <div className="rounded-3xl border border-sand-200 bg-white p-7">
            <h2 className="text-lg font-bold text-ink-950">What&apos;s included</h2>
            <ul className="mt-4 space-y-3 text-sm text-ink-800">
              {included.map((i) => (
                <li key={i} className="flex gap-3">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-orange-700" aria-hidden />
                  {i}
                </li>
              ))}
            </ul>
          </div>
        </ContactAside>
      </div>
    </>
  );
}
