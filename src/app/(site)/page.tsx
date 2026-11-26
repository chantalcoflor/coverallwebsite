import {
  Anchor,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  ClipboardCheck,
  Droplets,
  Factory,
  Flame,
  FlaskConical,
  Hammer,
  Layers,
  Paintbrush,
  PaintRoller,
  Search,
  ShieldCheck,
  SprayCan,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { ProductCard } from "@/components/product/product-card";
import { site } from "@/config/site";
import { categories } from "@/data/catalog";
import { companyProfile } from "@/data/company-profile";
import { getFeaturedProducts } from "@/lib/catalog";

const stats = [
  { value: String(site.foundedYear), label: "Manufacturing since" },
  { value: `${site.employees}`, label: "Skilled employees" },
  { value: `${site.clientAccounts}+`, label: "Client accounts" },
  { value: "Free", label: "Site inspection & quotation" },
];

const services = [
  {
    icon: Droplets,
    title: "Waterproofing",
    body: "Roof decks, metal roofs, gutters, concrete slabs, basements and water tanks.",
  },
  {
    icon: ShieldCheck,
    title: "Protective & industrial coatings",
    body: "Anti-corrosion systems for steel structures, condenser pipes, goosenecks and equipment.",
  },
  {
    icon: Layers,
    title: "Floor coatings & toppings",
    body: "Epoxy and self-levelling floors for plants, warehouses, parking areas and helipads.",
  },
  {
    icon: Flame,
    title: "Heat-resistant & tank lining",
    body: "High-temperature coatings and epoxy linings for tanks and cisterns.",
  },
];

const process = [
  { icon: Search, title: "Free inspection", body: "We assess the surface and conditions on site." },
  {
    icon: ClipboardCheck,
    title: "Free quotation",
    body: "A clear scope, system and price for your project.",
  },
  { icon: PaintRoller, title: "Application", body: "Our crews apply COVERALL products to spec." },
  { icon: BadgeCheck, title: "Warranty", body: "We stand behind the work after turnover." },
];

const categoryIcons: Record<string, typeof Droplets> = {
  latex: PaintRoller,
  waterproofing: Droplets,
  "epoxy-primers": ShieldCheck,
  topcoats: Layers,
  "high-temperature": Flame,
  "grouts-bonding": Hammer,
  "primers-enamels": Paintbrush,
  "chlorinated-rubber": SprayCan,
  marine: Anchor,
  "solvents-others": FlaskConical,
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: site.legalName,
  alternateName: [site.shortName, site.brandName],
  url: site.url,
  logo: `${site.url}/brand/logo-stacked.png`,
  foundingDate: site.foundedOn,
  email: site.contact.email,
  telephone: site.contact.telephone.e164,
  address: {
    "@type": "PostalAddress",
    streetAddress: `${site.address.line1}, ${site.address.barangay}`,
    addressLocality: site.address.city,
    addressRegion: site.address.province,
    postalCode: site.address.postalCode,
    addressCountry: site.address.countryCode,
  },
  contactPoint: site.contact.telephones.map((t) => ({
    "@type": "ContactPoint",
    telephone: t.e164,
    contactType: "customer service",
    areaServed: "PH",
    availableLanguage: ["en", "fil"],
  })),
  sameAs: [site.social.facebook, site.social.instagram],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden bg-ink-950 text-white">
        {/* soft orange glow + fine grid for depth */}
        <div
          aria-hidden
          className="absolute -top-48 -left-40 -z-10 size-[22rem] rounded-full bg-orange-500/20 blur-3xl sm:size-[36rem]"
        />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgb(255_255_255/0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.04)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)] bg-[size:56px_56px]"
        />

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:gap-8 lg:px-8 lg:py-28">
          <div className="lg:col-span-6">
            <p className="eyebrow text-orange-400">
              <span className="h-px w-8 bg-orange-400" aria-hidden />
              Paint manufacturer · Coatings contractor
            </p>
            <h1 className="mt-6 text-4xl leading-[1.05] font-extrabold sm:text-6xl lg:text-[4.25rem]">
              For your industrial <span className="accent-serif text-orange-400">paint</span> needs.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-200">
              COVERALL paints, protective coatings and waterproofing systems — made in Naic, Cavite
              and applied by our own crews for malls, plants and homes across the Philippines.{" "}
              <span className="text-white">{site.tagline}</span>
            </p>

            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/shop"
                className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-orange-500 px-7 text-base font-semibold text-ink-950 shadow-[0_10px_30px_-10px_rgb(253_102_0/0.7)] transition-all hover:bg-orange-400"
              >
                Shop Products
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/book-inspection"
                className="inline-flex h-12 items-center justify-center rounded-full border border-white/25 px-7 text-base font-semibold text-white transition-colors hover:border-white/50 hover:bg-white/5"
              >
                Book Free Site Inspection
              </Link>
            </div>

            <p className="mt-10 text-xs font-medium tracking-wide text-ink-300 uppercase">
              Trusted on projects for
            </p>
            <p className="mt-3 text-sm leading-relaxed font-semibold text-ink-100">
              SM Prime Holdings · Robinsons Land · Monde M.Y. San · Ginebra San Miguel · Vistamall ·
              XRC Mall Developer
            </p>
          </div>

          <div className="relative lg:col-span-6">
            <div className="relative aspect-[4/3.4] overflow-hidden rounded-[2rem] ring-1 ring-white/10">
              <Image
                src="/images/hero-rooftop-ducts.jpg"
                alt="Rooftop ducts coated and insulated by CPPMI"
                fill
                priority
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
              <div
                aria-hidden
                className="absolute inset-0 bg-gradient-to-t from-ink-950/60 via-transparent to-transparent"
              />
            </div>
            {/* floating proof card */}
            <div className="absolute -bottom-6 left-4 flex items-center gap-4 rounded-2xl bg-ivory p-4 pr-6 text-ink-900 shadow-lift sm:left-8">
              <span className="grid size-12 place-items-center rounded-xl bg-orange-500 text-ink-950">
                <Factory className="size-6" aria-hidden />
              </span>
              <span>
                <span className="block text-sm font-bold">Factory-direct since 2002</span>
                <span className="block text-xs text-muted-foreground">
                  Naic, Cavite manufacturing plant
                </span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Trust stats ──────────────────────────────────────────────────── */}
      <section aria-label="Company highlights" className="border-b border-sand-200 bg-ivory">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-px px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
          {stats.map((s) => (
            <div
              key={s.label}
              className="px-2 py-4 text-center md:border-l md:border-sand-200 md:first:border-l-0"
            >
              <dt className="sr-only">{s.label}</dt>
              <dd className="text-4xl font-extrabold tracking-tight text-ink-900 sm:text-5xl">
                {s.value}
              </dd>
              <dd className="mt-2 text-sm font-medium text-muted-foreground">{s.label}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ── Product categories ───────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow text-orange-700">Our products</p>
            <h2 className="mt-4 max-w-2xl text-3xl font-extrabold sm:text-5xl">
              Paints &amp; coatings, <span className="accent-serif text-orange-700">made</span> in
              the Philippines
            </h2>
          </div>
          <Link
            href="/shop"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-ink-900"
          >
            View all products
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>

        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((c, i) => {
            const Icon = categoryIcons[c.slug] ?? PaintRoller;
            const featured = i < 2;
            return (
              <li key={c.slug} className={featured ? "lg:col-span-2" : ""}>
                <Link
                  href={`/shop?category=${c.slug}`}
                  className={`group flex h-full flex-col justify-between rounded-2xl border p-6 transition-all hover:-translate-y-0.5 hover:shadow-lift ${
                    featured
                      ? "border-transparent bg-ink-900 text-white"
                      : "border-sand-200 bg-white text-ink-900"
                  }`}
                >
                  <span
                    className={`grid size-11 place-items-center rounded-xl ${
                      featured ? "bg-orange-500 text-ink-950" : "bg-orange-50 text-orange-700"
                    }`}
                  >
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="mt-8 block">
                    <span className="flex items-center justify-between gap-2 text-lg font-bold">
                      {c.name}
                      <ArrowUpRight
                        className={`size-5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                          featured ? "text-orange-400" : "text-orange-700"
                        }`}
                        aria-hidden
                      />
                    </span>
                    <span
                      className={`mt-2 block text-sm leading-relaxed ${
                        featured ? "text-ink-200" : "text-muted-foreground"
                      }`}
                    >
                      {c.description}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ── Popular products ─────────────────────────────────────────────── */}
      <FeaturedProducts />

      {/* ── Services + process ───────────────────────────────────────────── */}
      <section className="bg-sand-100">
        <div className="mx-auto grid max-w-7xl gap-16 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-5">
            <p className="eyebrow text-orange-700">Contracting services</p>
            <h2 className="mt-4 text-3xl font-extrabold sm:text-5xl">
              <span className="block">We supply it.</span>
              <span className="accent-serif block text-orange-700">We apply it.</span>
            </h2>
            <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
              One team from product to application — so the coating system on your site is the one
              it was designed to be.
            </p>
            <ol className="mt-10 space-y-6">
              {process.map((step, i) => (
                <li key={step.title} className="flex gap-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink-900 text-sm font-bold text-orange-400">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span>
                    <span className="block font-bold text-ink-900">{step.title}</span>
                    <span className="block text-sm text-muted-foreground">{step.body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <ul className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            {services.map((s) => (
              <li
                key={s.title}
                className="rounded-2xl border border-sand-200 bg-white p-7 shadow-soft"
              >
                <s.icon className="size-7 text-orange-600" aria-hidden />
                <h3 className="mt-6 text-xl font-bold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Mission strip ────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-5xl px-4 py-20 text-center sm:px-6 sm:py-28">
        <p className="eyebrow text-orange-700">Our vision</p>
        <blockquote className="mt-6 font-serif text-3xl leading-snug text-ink-900 italic sm:text-4xl">
          “{companyProfile.vision.replace("Our vision is for a", "A")}”
        </blockquote>
      </section>

      {/* ── CTA band ─────────────────────────────────────────────────────── */}
      <section className="px-4 pb-20 sm:px-6 lg:px-8">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-orange-500 px-6 py-14 sm:px-12 sm:py-16">
          <div
            aria-hidden
            className="absolute -right-20 -bottom-24 size-80 rotate-12 rounded-[3rem] bg-orange-400/60"
          />
          <div
            aria-hidden
            className="absolute -right-4 -bottom-10 size-56 rotate-12 rounded-[2.5rem] bg-ink-950/10"
          />
          <div className="relative flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div>
              <h2 className="max-w-2xl text-3xl font-extrabold text-ink-950 sm:text-4xl">
                Not sure which system you need?
              </h2>
              <p className="mt-3 max-w-xl text-base font-medium text-ink-900/80">
                Book a free site inspection and our team will recommend the right coating — and
                quote it for free.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/book-inspection"
                className="inline-flex h-12 items-center justify-center rounded-full bg-ink-950 px-7 font-semibold text-white transition-colors hover:bg-ink-800"
              >
                Book Free Inspection
              </Link>
              <a
                href={`tel:${site.contact.telephone.e164}`}
                className="inline-flex h-12 items-center justify-center rounded-full border border-ink-950/25 px-7 font-semibold text-ink-950 transition-colors hover:bg-ink-950/5"
              >
                Call {site.contact.telephone.display}
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

async function FeaturedProducts() {
  const products = await getFeaturedProducts(4);
  if (products.length === 0) return null;
  return (
    <section className="border-y border-sand-200 bg-sand-100/60">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="eyebrow text-orange-700">Order online</p>
            <h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">
              Popular <span className="accent-serif text-orange-700">COVERALL</span> products
            </h2>
          </div>
          <Link
            href="/shop"
            className="group inline-flex items-center gap-2 text-sm font-semibold text-ink-900"
          >
            Shop all products
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p) => (
            <li key={p.id} className="flex">
              <ProductCard product={p} className="w-full" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
