import {
  ArrowRight,
  BadgeCheck,
  CreditCard,
  GraduationCap,
  HandCoins,
  MessageCircle,
  Phone,
  Search,
  ShoppingBag,
  Store,
  Truck,
  Wallet,
  Wrench,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { ProductCard } from "@/components/product/product-card";
import { BeforeAfter } from "@/components/site/before-after";
import { site } from "@/config/site";
import { categories } from "@/data/catalog";
import { companyProfile } from "@/data/company-profile";
import { getFeaturedProducts } from "@/lib/catalog";

/*
 * Home page. Built to get a visitor to a product (or a free inspection) in one or two clicks:
 * search-first hero → best sellers with prices → shop by project → who we are → how to order.
 */

// TODO: client to confirm agent commission terms and perks before launch.
const agentPerks = [
  { icon: HandCoins, title: "Commission per project", note: "Paid when the client pays" },
  { icon: Wrench, title: "We do the technical work", note: "Inspection, quote and application" },
  { icon: Wallet, title: "No capital needed", note: "Free to join, no stock to buy" },
  { icon: GraduationCap, title: "Training & materials", note: "Product know-how and data sheets" },
];

const agentSteps = [
  {
    title: "Sign up — it's free",
    body: "Tell us about yourself and the areas you cover. We'll call to walk you through it.",
  },
  {
    title: "Refer a project",
    body: "Send the client's details or a few site photos. We book a free site inspection.",
  },
  {
    title: "Earn your commission",
    body: "Our crews do the waterproofing. You're paid once the project is paid.",
  },
];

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

      {/* ── Hero: say what we sell, let people search or jump straight in ───── */}
      <section className="relative isolate overflow-hidden bg-ink-950 pt-nav text-white">
        <div
          aria-hidden
          className="absolute -top-40 -left-32 -z-10 size-[26rem] rounded-full bg-orange-500/20 blur-3xl"
        />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:px-8">
          <div>
            <p className="text-sm font-medium text-orange-300">
              Proudly made in Naic, Cavite since {site.foundedYear}
            </p>
            <h1 className="mt-3 text-4xl leading-[1.05] font-extrabold sm:text-5xl lg:text-6xl">
              Industrial paint, straight from{" "}
              <span className="accent-serif text-orange-400">our plant</span> to your project.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-200">
              Waterproofing, epoxy, polyurethane and protective coatings — the same COVERALL
              products our own crews use on malls, plants and homes. Order online or let us apply
              them for you.
            </p>

            <form action="/shop" role="search" className="mt-7 max-w-xl">
              <label htmlFor="home-search" className="sr-only">
                Search products
              </label>
              <div className="flex rounded-full bg-white p-1.5 shadow-lift">
                <Search className="my-auto ml-3 size-5 shrink-0 text-ink-500" aria-hidden />
                <input
                  id="home-search"
                  name="q"
                  type="search"
                  placeholder="Search paint, epoxy, RP100…"
                  className="min-w-0 flex-1 bg-transparent px-3 text-base text-ink-950 outline-none placeholder:text-ink-300"
                />
                <button
                  type="submit"
                  className="h-11 shrink-0 rounded-full bg-orange-500 px-5 text-sm font-semibold text-ink-950 transition-colors hover:bg-orange-400 sm:px-6"
                >
                  Search
                </button>
              </div>
            </form>

            <div className="mt-6">
              <p className="text-sm text-ink-300">What are you working on?</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {projects.map((p) => (
                  <li key={p.surface}>
                    <Link
                      href={`/paint-systems#${p.surface}`}
                      className="inline-flex h-9 items-center rounded-full border border-white/15 bg-white/5 px-4 text-sm font-medium text-white transition-colors hover:border-orange-400 hover:bg-white/10"
                    >
                      {p.title.split(" & ")[0]}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Link
                href="/shop"
                className="group inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 font-semibold text-ink-950 transition-colors hover:bg-orange-50"
              >
                <ShoppingBag className="size-4" aria-hidden />
                Shop all products
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/book-inspection"
                className="text-sm font-semibold text-white underline decoration-orange-400 decoration-2 underline-offset-[6px] hover:decoration-white"
              >
                Or book a free site inspection
              </Link>
            </div>
          </div>

          <div className="relative">
            <figure>
              <BeforeAfter
                priority
                className="aspect-[5/4] rounded-3xl ring-1 ring-white/10"
                before={{
                  src: "/images/ahu-room-before-wide.jpg",
                  alt: "AHU room on a mall rooftop before repainting: weathered grey walls with white patch repairs",
                }}
                after={{
                  src: "/images/ahu-room-after.jpg",
                  alt: "The same AHU room after our crews repainted it: clean, even grey finish",
                }}
              />
              <figcaption className="mt-3 text-sm text-ink-200">
                AHU room at Vista Mall Bataan, topcoated with COVERALL LX02 Semi-Gloss Latex — drag
                to compare.
              </figcaption>
            </figure>
            {/* The topcoat used on this AHU room — links to the product */}
            <Link
              href="/shop/c-lx02-semi-gloss-latex"
              className="absolute -top-6 -right-3 w-28 drop-shadow-2xl transition-transform hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/60 sm:-right-6 sm:w-36"
            >
              <Image
                src="/images/products/c-lx02-semi-gloss-latex.webp"
                alt="COVERALL LX02 Semi-Gloss Latex, the topcoat used on this AHU room"
                width={420}
                height={540}
                className="h-auto w-full"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* ── Trust bar ─────────────────────────────────────────────────────── */}
      <section className="border-b border-sand-200 bg-white">
        <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-3 px-4 py-5 text-sm sm:px-6 lg:grid-cols-4 lg:px-8">
          <TrustItem
            icon={BadgeCheck}
            title="Factory-direct prices"
            note="No middlemen — VAT included"
          />
          <TrustItem icon={CreditCard} title="Pay your way" note="GCash, Maya, card, bank, COD" />
          <TrustItem icon={Truck} title="Delivered nationwide" note="Or free pick-up in Naic" />
          <TrustItem
            icon={Phone}
            title="Real people to help"
            note={site.contact.telephone.display}
          />
        </ul>
      </section>

      <BestSellers />

      {/* ── Shop by project ───────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <SectionHead
          title="Shop by project"
          note="Tell us the surface — we'll show you the right coating system, step by step."
          link={{ href: "/paint-systems", label: "All paint systems" }}
        />
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <li key={p.surface}>
              <div className="group relative flex h-full overflow-hidden rounded-2xl border border-sand-200 bg-white transition-shadow hover:shadow-lift">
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
                  <span className="mt-auto flex items-center gap-1 pt-4 text-sm font-semibold text-teal-700">
                    See what to use
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
                <div className="relative w-28 shrink-0 bg-[radial-gradient(circle_at_50%_60%,#ffffff_0%,#f4ede4_75%)] sm:w-32">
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

        <div className="mt-8 rounded-2xl bg-sand-100/70 p-5">
          <p className="text-sm font-semibold text-ink-950">Or browse by category</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/shop?category=${c.slug}`}
                  className="inline-flex h-9 items-center rounded-full bg-white px-4 text-sm font-medium text-ink-900 ring-1 ring-sand-300 transition-colors hover:bg-ink-900 hover:text-white hover:ring-ink-900"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── Agent program: recruit agents who bring in waterproofing projects ── */}
      {/* Contrast: ink-950/ink-800 on orange-50 ≥ 12:1; white on ink-950 ≈ 18:1;
          ink-950 on orange-500 ≈ 5.9:1 (bold step numbers only). */}
      <section id="agents" aria-labelledby="agents-title" className="bg-orange-50">
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:items-center lg:px-8">
          <div>
            <p className="eyebrow text-ink-950">
              <span aria-hidden className="size-2 rounded-full bg-orange-500" />
              COVERALL Agent Program
            </p>
            <h2
              id="agents-title"
              className="mt-3 text-3xl leading-tight font-extrabold text-ink-950 sm:text-4xl"
            >
              Bring us waterproofing projects. Earn on every job.
            </h2>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-800">
              Know a leaking roof deck, a building that needs waterproofing or a water tank that
              needs lining? Refer it to us. Our team inspects, quotes and does the work with
              COVERALL products, and you earn a commission when the project goes ahead.
            </p>
            <ul className="mt-6 grid gap-x-6 gap-y-3 text-ink-950 sm:grid-cols-2">
              {agentPerks.map(({ icon: Icon, title, note }) => (
                <li key={title} className="flex gap-3">
                  <Icon className="mt-0.5 size-5 shrink-0 text-orange-700" aria-hidden />
                  <span>
                    <span className="block font-bold">{title}</span>
                    <span className="block text-sm text-ink-800">{note}</span>
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/agents"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-ink-950 px-6 font-semibold text-white transition-colors hover:bg-ink-800 focus-visible:ring-4 focus-visible:ring-orange-500/50 focus-visible:outline-none"
              >
                Become an Agent
                <ArrowRight className="size-4" aria-hidden />
              </Link>
              <a
                href={`tel:${site.contact.telephone.e164}`}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 font-semibold text-ink-950 ring-1 ring-ink-950/25 transition-colors hover:ring-ink-950 focus-visible:ring-4 focus-visible:ring-orange-500/50 focus-visible:outline-none"
              >
                <Phone className="size-4" aria-hidden />
                Ask us first: {site.contact.telephone.display}
              </a>
            </div>
          </div>

          <ol className="space-y-4 rounded-3xl bg-white p-6 shadow-soft ring-1 ring-orange-100 sm:p-8">
            <li className="text-sm font-semibold tracking-wide text-ink-800 uppercase">
              How it works
            </li>
            {agentSteps.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span
                  aria-hidden
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-orange-500 text-lg font-extrabold text-ink-950"
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-lg font-bold text-ink-950">{s.title}</h3>
                  <p className="mt-0.5 text-ink-800">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Who we are (personal) ─────────────────────────────────────────── */}
      <section className="bg-ink-950 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2 lg:items-center lg:px-8">
          <div>
            <h2 className="text-3xl font-extrabold sm:text-4xl">
              Hi, we&apos;re <span className="accent-serif text-orange-400">Coverall.</span>
            </h2>
            <div className="mt-5 space-y-4 text-lg leading-relaxed text-ink-200">
              {/* TODO: client to personalize — keep it in the family's own words */}
              <p>
                Coverall began as a family business on 14 February 2002. We still make our paints
                and coatings ourselves, in our own plant in Naic, Cavite.
              </p>
              <p>
                Today about {site.employees} of us in Naic, Cavite make every can you order here —
                and our own crews apply them, so we know firsthand what holds up on a roof deck in
                July.
              </p>
            </div>
            <p className="mt-5 font-heading text-lg font-semibold text-orange-300">
              — The CPPMI family, Naic, Cavite
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/about"
                className="inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-ink-950 hover:bg-orange-50"
              >
                Our story
              </Link>
              <a
                href={companyProfile.pdf.href}
                target="_blank"
                rel="noopener"
                className="inline-flex h-11 items-center rounded-full px-5 text-sm font-semibold text-white ring-1 ring-white/25 hover:bg-white/5"
              >
                Company profile (PDF)
              </a>
            </div>
          </div>

          <div className="rounded-3xl bg-white/5 p-6 ring-1 ring-white/10 sm:p-8">
            <div className="flex items-baseline justify-between gap-4">
              <h3 className="text-lg font-bold">Recent work from our crews</h3>
              <Link
                href="/projects"
                className="shrink-0 text-sm font-semibold text-orange-300 hover:underline"
              >
                See all
              </Link>
            </div>
            <ul className="mt-4 divide-y divide-white/10">
              {recentWork.map((w) => (
                <li key={w.client} className="py-3">
                  <p className="font-semibold text-white">{w.client}</p>
                  <p className="text-sm text-ink-300">{w.work}</p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-ink-300">
              {site.clientAccounts}+ client accounts and counting.
            </p>
          </div>
        </div>
      </section>

      {/* ── How ordering works ────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <SectionHead
          title="Ordering is simple"
          note="No account needed — check out as a guest in a few minutes."
        />
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          <Step n={1} icon={ShoppingBag} title="Pick your products">
            Choose White, Black or any custom color — we confirm custom colors before mixing.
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
          <Step n={3} icon={Store} title="Delivered or picked up">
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
            <p className="mt-2 max-w-2xl text-base text-ink-900/80">
              Send us a few photos or book a visit. Our technical team will recommend the right
              system and quote it — free, no obligation.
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
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 font-semibold text-ink-950 ring-1 ring-ink-950/25 hover:bg-ink-950/5"
            >
              <MessageCircle className="size-4" aria-hidden /> Message us
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

async function BestSellers() {
  const products = await getFeaturedProducts(4);
  if (products.length === 0) return null;
  return (
    <section className="bg-sand-100/60">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <SectionHead
          title="Best sellers"
          note="Order online — prices include VAT."
          link={{ href: "/shop", label: "Shop all products" }}
        />
        {/* Swipeable row on phones, grid on larger screens */}
        <ul className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {products.map((p) => (
            <li key={p.id} className="flex w-[78%] shrink-0 snap-start sm:w-auto">
              <ProductCard product={p} className="w-full" />
            </li>
          ))}
        </ul>
      </div>
    </section>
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

function TrustItem({
  icon: Icon,
  title,
  note,
}: {
  icon: typeof Truck;
  title: string;
  note: string;
}) {
  return (
    <li className="flex items-center gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700">
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="leading-tight">
        <span className="block font-semibold text-ink-950">{title}</span>
        <span className="block text-xs text-ink-500">{note}</span>
      </span>
    </li>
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
        <span className="flex size-8 items-center justify-center rounded-full bg-ink-900 text-sm font-bold text-white">
          {n}
        </span>
        <Icon className="size-5 text-teal-700" aria-hidden />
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
  openingHours: site.hours.schema,
  sameAs: [site.social.facebook, site.social.instagram],
};
