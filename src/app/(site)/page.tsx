import {
  ArrowRight,
  BadgeCheck,
  CreditCard,
  MessageCircle,
  Search,
  ShoppingBag,
  Truck,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { ProductVisual } from "@/components/product/product-visual";
import { site } from "@/config/site";
import { categories } from "@/data/catalog";
import { getFeaturedProducts } from "@/lib/catalog";

/*
 * Home page. Built to get a visitor to a product (or a free inspection) in one or two clicks:
 * products-first hero (search + best sellers with prices) → categories → shop by project →
 * who we are (real job photo) → how to order → closing call to action.
 */

const projects = [
  {
    surface: "concrete-roof",
    title: "Roof deck & slab waterproofing",
    blurb: "Stop leaks on concrete roofs, gutters and slabs.",
    image: "/images/products/c-c20-elastomeric-liquid-membrane.webp",
    shop: "/shop?category=waterproofing",
  },
  {
    surface: "metal-roof",
    title: "Metal & GI roofs",
    blurb: "Rust protection and color for corrugated roofing.",
    image: "/images/products/c-rp100-roofing-paint.webp",
    shop: "/shop/c-rp100-roofing-paint",
  },
  {
    surface: "floor",
    title: "Warehouse & plant floors",
    blurb: "Hard-wearing epoxy floors for heavy traffic.",
    image: "/images/products/c-373-polyamide-epoxy-floor-coating.webp",
    shop: "/shop?category=topcoats",
  },
  {
    surface: "steel-structure",
    title: "Steel structures & pipes",
    blurb: "Primer-to-topcoat systems against corrosion.",
    image: "/images/products/c-pu-202f-polyurethane-topcoat.webp",
    shop: "/shop?category=epoxy-primers",
  },
  {
    surface: "water-tank",
    title: "Water tanks & cisterns",
    blurb: "Epoxy tank lining for potable and process water.",
    image: "/images/products/c-tle-fg-tank-lining-epoxy.webp",
    shop: "/shop/c-tle-fg-tank-lining-epoxy",
  },
  {
    surface: "high-temp",
    title: "Hot surfaces",
    blurb: "Heat-resistant coatings rated up to 1500°F.",
    image: "/images/products/c-htc-600f-heat-resistant-coating-400f-600f.webp",
    shop: "/shop?category=high-temperature",
  },
] as const;

/** From the "Partial list of completed projects" in the 2026 company profile. */
const recentWork = [
  { client: "Vistamall Sta. Rosa", work: "Roof deck waterproofing, phases 1 to 3" },
  {
    client: "Monde M.Y. San Corporation",
    work: "Waterproofing and repainting at the Cainta and Calamba plants",
  },
  {
    client: "SM Prime Holdings",
    work: "Anti-corrosion coating of condenser pipes and cooling towers",
  },
  { client: "Robinsons Land", work: "Concrete slab and metal roof waterproofing across malls" },
  { client: "Anvaya Cove, Bataan", work: "Repair and repainting of the helipad" },
  { client: "Westlake Medical Center", work: "Wall waterproofing and crack repair" },
];

const paymentMethods = [
  "GCash",
  "Maya",
  "QR Ph",
  "Visa / Mastercard",
  "Bank transfer",
  "Cash on delivery",
];

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      {/* ── Hero: products first. Search on the left, best sellers with prices on the right ── */}
      <section className="pt-nav relative isolate overflow-hidden bg-white">
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 -z-10 h-[34rem] bg-[linear-gradient(180deg,#f4f4f2_0%,#ffffff_100%)]"
        />
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-8 px-4 pt-8 pb-10 sm:px-6 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center lg:gap-12 lg:px-8 lg:pb-14">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink-800 ring-1 ring-sand-200">
              <span className="size-1.5 rounded-full bg-orange-500" aria-hidden />
              Made in Naic, Cavite since {site.foundedYear}
            </p>
            <h1 className="mt-4 text-4xl leading-[1.04] font-extrabold text-ink-950 sm:text-5xl lg:text-[3.6rem]">
              Industrial paint &amp; coatings,{" "}
              <span className="text-orange-600">factory-direct.</span>
            </h1>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-ink-700">
              Waterproofing, epoxy and protective coatings our own crews use on malls and plants.
              Order online at plant prices, delivered nationwide.
            </p>

            <form action="/shop" role="search" className="mt-6 max-w-lg">
              <label htmlFor="home-search" className="sr-only">
                Search products
              </label>
              <div className="flex rounded-full bg-white p-1.5 shadow-soft ring-1 ring-sand-300 focus-within:ring-2 focus-within:ring-orange-500">
                <Search className="my-auto ml-3 size-5 shrink-0 text-ink-500" aria-hidden />
                <input
                  id="home-search"
                  name="q"
                  type="search"
                  placeholder="Search paint, epoxy, RP100…"
                  className="min-w-0 flex-1 bg-transparent px-3 text-base text-ink-950 outline-none placeholder:text-ink-500"
                />
                <button
                  type="submit"
                  className="h-11 shrink-0 rounded-full bg-ink-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-ink-700 sm:px-6"
                >
                  Search
                </button>
              </div>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/shop"
                className="group inline-flex h-12 items-center gap-2 rounded-full bg-orange-500 px-6 font-semibold text-ink-950 shadow-[0_8px_24px_-10px_rgb(253_102_0/0.8)] transition-colors hover:bg-orange-400"
              >
                <ShoppingBag className="size-4" aria-hidden />
                Shop all products
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/book-inspection"
                className="inline-flex h-12 items-center rounded-full px-5 font-semibold text-ink-900 ring-1 ring-sand-300 transition-colors hover:bg-ink-900 hover:text-white hover:ring-ink-900"
              >
                Free site inspection
              </Link>
            </div>

            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-700">
              {["Prices include VAT", "GCash, Maya, card, COD", "Free pick-up in Naic"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <BadgeCheck className="size-4 text-orange-600" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <HeroProducts />
        </div>
      </section>

      {/* ── Category row ───────────────────────────────────────────────────── */}
      <section className="border-y border-sand-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            <li className="flex shrink-0 items-center pr-2 text-sm font-semibold text-ink-950">
              Shop by category
            </li>
            {categories.map((c) => (
              <li key={c.slug} className="shrink-0">
                <Link
                  href={`/shop?category=${c.slug}`}
                  className="inline-flex h-9 items-center rounded-full bg-sand-100 px-4 text-sm font-medium text-ink-900 transition-colors hover:bg-ink-900 hover:text-white"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Shop by project ───────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <SectionHead
          title="What are you working on?"
          note="Pick the surface. We'll show you the right coating system, step by step."
          link={{ href: "/paint-systems", label: "All paint systems" }}
        />
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <li key={p.surface}>
              <div className="group relative flex h-full overflow-hidden rounded-2xl border border-sand-200 bg-white transition-all hover:-translate-y-0.5 hover:border-ink-900 hover:shadow-lift">
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-bold text-ink-950">
                    <Link
                      href={`/paint-systems#${p.surface}`}
                      className="after:absolute after:inset-0 after:content-['']"
                    >
                      {p.title}
                    </Link>
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-700">{p.blurb}</p>
                  <span className="mt-auto flex items-center gap-1 pt-4 text-sm font-semibold text-orange-700">
                    See what to use
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
                <div className="relative w-28 shrink-0 bg-sand-100 sm:w-32">
                  <Image
                    src={p.image}
                    alt=""
                    fill
                    sizes="128px"
                    className="object-contain p-2 transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ── Who we are: real job photo + family story ───────────────────────── */}
      <section className="bg-ink-950 text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center lg:px-8">
          <figure>
            {/* Ducts fill the bottom third of the photo, so the crop is anchored to the bottom */}
            <div className="relative aspect-[16/10] overflow-hidden rounded-3xl ring-1 ring-white/10">
              <Image
                src="/images/hero-rooftop-ducts.jpg"
                alt="White-coated rooftop air-conditioning ducts finished by CPPMI crews"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover object-[50%_96%]"
              />
            </div>
            <figcaption className="mt-3 text-sm text-ink-300">
              Rooftop ducts coated by our crews, with the same COVERALL products sold here.
            </figcaption>
          </figure>

          <div>
            <h2 className="text-3xl font-extrabold sm:text-4xl">
              Hi, we&apos;re <span className="text-orange-400">Coverall.</span>
            </h2>
            <div className="mt-4 space-y-3 text-lg leading-relaxed text-ink-200">
              {/* TODO: client to personalize — keep it in the family's own words */}
              <p>
                Coverall began as a family business on 14 February 2002. We still make our paints
                and coatings ourselves, in our own plant in Naic, Cavite.
              </p>
              <p>
                About {site.employees} of us make every can you order here, and our own crews
                apply them, so we know what holds up on a roof deck in July.
              </p>
            </div>
            <ul className="mt-6 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {recentWork.slice(0, 4).map((w) => (
                <li key={w.client} className="border-l-2 border-orange-500 pl-3">
                  <p className="font-semibold text-white">{w.client}</p>
                  <p className="text-ink-300">{w.work}</p>
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/projects"
                className="inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-ink-950 hover:bg-orange-50"
              >
                See our projects
              </Link>
              <Link
                href="/about"
                className="inline-flex h-11 items-center rounded-full px-5 text-sm font-semibold text-white ring-1 ring-white/25 hover:bg-white/5"
              >
                Our story
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── How ordering works ────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <SectionHead
          title="Ordering is simple"
          note="No account needed. Check out as a guest in a few minutes."
        />
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          <Step n={1} icon={ShoppingBag} title="Pick your products">
            Choose White, Black or any custom color. We confirm custom colors before mixing.
          </Step>
          <Step n={2} icon={CreditCard} title="Pay the way you like">
            <span className="mt-2 flex flex-wrap gap-1.5">
              {paymentMethods.map((m) => (
                <span
                  key={m}
                  className="rounded-md bg-sand-100 px-2 py-0.5 text-xs font-semibold text-ink-800"
                >
                  {m}
                </span>
              ))}
            </span>
          </Step>
          <Step n={3} icon={Truck} title="Delivered or picked up">
            Delivery across the Philippines, or free pick-up at our Naic plant. You get an email
            with your order form.
          </Step>
        </ol>
      </section>

      {/* ── Closing call to action ────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8">
        <div className="grid gap-6 rounded-3xl bg-orange-500 p-7 text-ink-950 sm:p-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              Not sure what your project needs?
            </h2>
            <p className="mt-2 max-w-2xl text-base text-ink-950/80">
              Send us a few photos or book a visit. Our technical team will recommend the right
              system and quote it, free and with no obligation.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/book-inspection"
              className="inline-flex h-12 items-center justify-center rounded-full bg-ink-950 px-6 font-semibold text-white hover:bg-ink-800"
            >
              Book free inspection
            </Link>
            <Link
              href="/contact#message"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white/90 px-6 font-semibold text-ink-950 hover:bg-white"
            >
              <MessageCircle className="size-4" aria-hidden /> Message us
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

/** Best sellers with prices, right in the hero. Swipe row on phones, 2×2 grid from sm up. */
async function HeroProducts() {
  const products = await getFeaturedProducts(4);
  if (products.length === 0) return null;
  return (
    <div className="rounded-3xl bg-white p-4 shadow-lift ring-1 ring-sand-200 sm:p-5">
      <div className="flex items-center justify-between gap-3 px-1">
        <h2 className="text-base font-bold text-ink-950">Best sellers</h2>
        <Link
          href="/shop"
          className="group inline-flex items-center gap-1 text-sm font-semibold text-orange-700 hover:text-orange-600"
        >
          View all
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
      <ul className="-mx-4 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0">
        {products.map((p) => (
          <li key={p.id} className="w-[62%] shrink-0 snap-start sm:w-auto">
            <div className="group relative flex h-full flex-col overflow-hidden rounded-2xl bg-sand-100 transition-shadow hover:shadow-soft hover:ring-1 hover:ring-ink-900">
              <ProductVisual
                code={p.code}
                name={p.name}
                unit={p.unit}
                imageUrl={p.imageUrl}
                className="aspect-[16/11] transition-transform duration-500 group-hover:scale-[1.04]"
                sizes="(min-width: 1024px) 24vw, (min-width: 640px) 45vw, 62vw"
              />
              <div className="flex flex-1 flex-col bg-white p-3">
                <p className="text-[0.7rem] font-semibold tracking-wide text-orange-700">
                  {p.code ?? p.category.name}
                </p>
                <h3 className="text-sm leading-snug font-semibold text-ink-950">
                  <Link
                    href={`/shop/${p.slug}`}
                    className="outline-none after:absolute after:inset-0 after:content-['']"
                  >
                    {p.name}
                  </Link>
                </h3>
                <div className="mt-auto flex items-end justify-between gap-2 pt-2">
                  {p.priceLabel && (
                    <p className="text-base font-extrabold text-ink-950">
                      {p.priceLabel}
                      <span className="block text-[0.7rem] font-medium text-ink-500">
                        per {p.unit}
                      </span>
                    </p>
                  )}
                  <span
                    aria-hidden
                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink-900 text-white transition-colors group-hover:bg-orange-500 group-hover:text-ink-950"
                  >
                    <ArrowRight className="size-4" />
                  </span>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SectionHead({
  title,
  note,
  link,
}: {
  title: string;
  note?: string;
  link?: { href: string; label: string };
}) {
  return (
    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div>
        <h2 className="text-2xl font-extrabold text-ink-950 sm:text-3xl">{title}</h2>
        {note && <p className="mt-1.5 text-ink-700">{note}</p>}
      </div>
      {link && (
        <Link
          href={link.href}
          className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-ink-900 hover:text-orange-700"
        >
          {link.label}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

function Step({
  n,
  icon: Icon,
  title,
  children,
}: {
  n: number;
  icon: typeof Truck;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <li className="rounded-2xl border border-sand-200 bg-white p-6">
      <div className="flex items-center gap-3">
        <span className="flex size-8 items-center justify-center rounded-full bg-orange-500 text-sm font-bold text-ink-950">
          {n}
        </span>
        <Icon className="size-5 text-ink-700" aria-hidden />
      </div>
      <h3 className="mt-4 font-bold text-ink-950">{title}</h3>
      <div className="mt-1.5 text-sm leading-relaxed text-ink-700">{children}</div>
    </li>
  );
}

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
