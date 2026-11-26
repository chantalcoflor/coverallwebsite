import {
  BadgeCheck,
  ClipboardCheck,
  Droplets,
  Flame,
  Layers,
  PaintRoller,
  Search,
  ShieldCheck,
  Ship,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/site/page-header";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Waterproofing & Coating Application Services",
  description:
    "CPPMI applies waterproofing, protective and industrial coatings, floor coatings, tank linings and heat-resistant coatings. Free site inspection and quotation.",
  alternates: { canonical: "/services" },
};

const services = [
  {
    icon: Droplets,
    title: "Waterproofing",
    body: "Concrete roof decks and slabs, metal roofs and gutters, steel gutters, basements, and repair of cracks on concrete walls.",
  },
  {
    icon: ShieldCheck,
    title: "Protective & anti-corrosion coatings",
    body: "Coating systems for steel structures, condenser pipes, goosenecks, ladders, railings and plant equipment.",
  },
  {
    icon: Layers,
    title: "Floor coatings & toppings",
    body: "Epoxy and self-levelling floor systems for plants, warehouses, parking areas and helipads.",
  },
  {
    icon: PaintRoller,
    title: "Tank lining",
    body: "Epoxy lining installation for water tanks and cistern walls.",
  },
  {
    icon: Flame,
    title: "Heat-resistant coatings",
    body: "High-temperature coatings for exhaust pipes, stacks, mufflers and ovens, chosen by operating temperature.",
  },
  {
    icon: Ship,
    title: "Marine & industrial painting",
    body: "Marine paints and industrial painting for buildings, walls and structures.",
  },
];

const steps = [
  {
    icon: Search,
    title: "Free site inspection",
    body: "Our technical team visits, checks the surface and takes measurements.",
  },
  {
    icon: ClipboardCheck,
    title: "Free quotation",
    body: "You receive a written scope, recommended coating system and price.",
  },
  {
    icon: PaintRoller,
    title: "Application",
    body: "Our own trained crews prepare the surface and apply COVERALL products to spec.",
  },
  {
    icon: BadgeCheck,
    title: "Turnover & warranty",
    body: "We hand over the finished work and stand behind it after turnover.",
  },
];

export default function ServicesPage() {
  return (
    <>
      <PageHeader
        tone="ink"
        eyebrow="Services"
        title={
          <>
            We supply it. <span className="accent-serif text-orange-400">We apply it.</span>
          </>
        }
        intro="Besides manufacturing COVERALL products, CPPMI applies them — so one company is responsible for both the coating and the workmanship."
        crumbs={[{ label: "Services" }]}
      >
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/book-inspection"
            className="inline-flex h-12 items-center justify-center rounded-full bg-orange-500 px-7 font-semibold text-ink-950 hover:bg-orange-400"
          >
            Book Free Inspection
          </Link>
          <a
            href={`tel:${site.contact.telephone.e164}`}
            className="inline-flex h-12 items-center justify-center rounded-full px-7 font-semibold text-white ring-1 ring-white/25 hover:bg-white/5"
          >
            Call {site.contact.telephone.display}
          </a>
        </div>
      </PageHeader>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {services.map(({ icon: Icon, title, body }) => (
            <li key={title} className="rounded-3xl border border-sand-200 bg-white p-7 shadow-soft">
              <span className="flex size-11 items-center justify-center rounded-xl bg-orange-50 text-orange-700">
                <Icon className="size-5" aria-hidden />
              </span>
              <h2 className="mt-6 text-lg font-bold text-ink-950">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-700">{body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-sand-100/60">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <h2 className="text-3xl font-extrabold text-ink-950">How a project works</h2>
          <ol className="mt-10 grid gap-5 md:grid-cols-4">
            {steps.map(({ icon: Icon, title, body }, i) => (
              <li key={title} className="relative rounded-3xl bg-white p-7 shadow-soft">
                <span className="text-xs font-bold tracking-widest text-orange-700">
                  STEP {i + 1}
                </span>
                <Icon className="mt-4 size-6 text-ink-900" aria-hidden />
                <h3 className="mt-4 font-bold text-ink-950">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-700">{body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10 text-ink-700">
            Have drawings or a bill of materials?{" "}
            <Link href="/request-quote" className="font-semibold text-orange-700 underline">
              Send a quotation request
            </Link>{" "}
            and attach your files.
          </p>
        </div>
      </section>
    </>
  );
}
