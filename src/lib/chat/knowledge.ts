import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { site } from "@/config/site";
import { paintSystems } from "@/data/catalog";
import { companyProfile } from "@/data/company-profile";
import { tdsFacts } from "@/data/tds-facts";
import { db } from "@/lib/db";
import { formatPHPCompact } from "@/lib/money";
import { getDeliveryZones, getStoreSettings } from "@/lib/settings";

import type { ChatKnowledge, ChatProduct, KnowledgeEntry } from "./engine";

/** Extra words people use for each paint system (matched against the question). */
const SYSTEM_KEYWORDS: Record<string, string[]> = {
  "concrete-roof": [
    "roof deck",
    "rooftop",
    "concrete roof",
    "slab",
    "leak",
    "leaking",
    "tumutulo",
    "bubong",
    "roof",
  ],
  "metal-roof": ["metal roof", "gi roof", "galvanized", "yero", "corrugated", "roofing sheet"],
  "steel-structure": [
    "steel",
    "beam",
    "pipe",
    "pipes",
    "railing",
    "structure",
    "rust",
    "kalawang",
    "metal",
  ],
  floor: ["floor", "flooring", "warehouse", "parking", "sahig", "epoxy floor"],
  "water-tank": ["tank", "cistern", "water tank", "tangke", "potable"],
  "high-temp": ["hot", "heat", "chimney", "exhaust", "boiler", "oven", "high temperature"],
};

/** Live products with per-color prices (same tags as the shop, so edits show at once). */
async function getChatProducts(): Promise<ChatProduct[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const rows = await db.product.findMany({
    where: { isActive: true, category: { isActive: true } },
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
    select: {
      code: true,
      name: true,
      slug: true,
      unit: true,
      shortDescription: true,
      isQuoteOnly: true,
      hasColorSwatches: true,
      coverageSqmPerUnit: true,
      tdsUrl: true,
      category: { select: { name: true } },
      variants: { where: { isAvailable: true }, select: { kind: true, priceCentavos: true } },
      colors: {
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { name: true, priceCentavos: true },
      },
    },
  });
  return rows.map((p) => {
    const v = (k: string) => p.variants.find((x) => x.kind === k)?.priceCentavos ?? null;
    const custom = v("CUSTOM");
    const colorPrices = p.hasColorSwatches
      ? [
          { name: "White", priceCentavos: v("WHITE") },
          { name: "Black", priceCentavos: v("BLACK") },
          ...p.colors.map((c) => ({ name: c.name, priceCentavos: c.priceCentavos ?? custom })),
        ].filter((c) => c.priceCentavos !== null)
      : [];
    const prices = [
      ...p.variants.map((x) => x.priceCentavos),
      ...colorPrices.map((c) => c.priceCentavos),
    ].filter((x): x is number => x !== null);
    return {
      code: p.code,
      name: p.name,
      slug: p.slug,
      category: p.category.name,
      unit: p.unit,
      shortDescription: p.shortDescription,
      isQuoteOnly: p.isQuoteOnly || prices.length === 0,
      minPriceCentavos: prices.length ? Math.min(...prices) : null,
      maxPriceCentavos: prices.length ? Math.max(...prices) : null,
      colorPrices,
      hasColors: p.hasColorSwatches,
      customPriceCentavos: custom,
      coverageSqmPerUnit: p.coverageSqmPerUnit,
      tdsUrl: p.tdsUrl,
    };
  });
}

/** Policies, company profile and services as answerable entries. */
async function buildEntries(): Promise<KnowledgeEntry[]> {
  const [settings, zones] = await Promise.all([getStoreSettings(), getDeliveryZones()]);
  const zoneLines = zones
    .map(
      (z) =>
        `${z.name}: ${z.feeCentavos === null ? "fee confirmed by our team after you order" : formatPHPCompact(z.feeCentavos)}${z.codAllowed && z.feeCentavos !== null ? " (cash on delivery available)" : ""}`,
    )
    .join("; ");
  const codAreas = zones
    .filter((z) => z.codAllowed && z.feeCentavos !== null)
    .map((z) => z.name)
    .join(" and ");
  const phones = site.contact.telephones.map((t) => t.display).join(" / ");
  const profile = companyProfile;

  return [
    {
      id: "delivery-areas",
      keywords: [
        "deliver",
        "delivery",
        "ship",
        "shipping",
        "delivery fee",
        "shipping fee",
        "where do you deliver",
        "provinces",
        "nationwide",
        "padala",
        "visayas",
        "mindanao",
        "metro manila",
        "cavite",
        "luzon",
      ],
      text: `We deliver across the Philippines. Delivery fees by area — ${zoneLines}. ${settings.pickup.enabled ? `You can also pick up for free at our plant: ${settings.pickup.address}.` : ""}`.trim(),
      links: [{ href: "/legal/delivery-returns", label: "Delivery & returns" }],
    },
    {
      id: "pickup",
      keywords: ["pick up", "pickup", "pick-up", "collect", "plant", "visit", "kunin"],
      text: settings.pickup.enabled
        ? `Pick-up is free at our plant: ${settings.pickup.address}. Choose "Free pick-up" at checkout — pick-up orders are paid first by GCash or bank transfer. We email you when your order is ready.`
        : "Pick-up is not available at the moment.",
    },
    {
      id: "payment",
      keywords: [
        "pay",
        "payment",
        "gcash",
        "card",
        "credit card",
        "bank",
        "bank transfer",
        "deposit",
        "cod",
        "cash on delivery",
        "bayad",
        "qr",
        "installment",
      ],
      text: `You can pay by GCash (Send Money to our GCash number, then upload the screenshot on your order page), by bank-to-bank transfer or deposit (upload your proof of payment on your order page)${codAreas ? `, or cash on delivery in ${codAreas}` : ""}. Pick-up orders are paid before collection by GCash or bank transfer. Our GCash and bank details are shown on your order page and in your order email.`,
    },
    {
      id: "vat",
      keywords: ["vat", "tax", "inclusive", "official receipt", "receipt", "invoice", "tin"],
      text: `All prices on the website include ${settings.vat.rateBps / 100}% VAT. The PDF order form you receive is not an official receipt — ask our team if you need one.`,
    },
    {
      id: "account",
      keywords: ["account", "sign up", "register", "login", "log in", "password"],
      text: "You don't need an account. Add products to your basket and check out as a guest — we send your confirmation and updates by email.",
    },
    {
      id: "order-status",
      keywords: [
        "order status",
        "track",
        "tracking",
        "my order",
        "order number",
        "where is my order",
        "cancel",
        "cancel order",
        "change order",
      ],
      text: "Your order confirmation email has a link to your order page, where you can see the status and download the order form. To change or cancel an order, call or email us with your order number.",
      links: [{ href: "/contact#message", label: "Contact us" }],
    },
    {
      id: "returns",
      keywords: [
        "return",
        "returns",
        "refund",
        "damaged",
        "defective",
        "leaking can",
        "wrong item",
        "replace",
        "replacement",
        "warranty",
        "isauli",
      ],
      text: `Tell us within 7 days of receipt if a product arrives damaged, leaking or is not what you ordered — we will replace it or refund you. Custom-color (tinted) products are made to order and cannot be returned unless they are defective. Call ${phones} or email ${site.contact.email} with your order number and photos.`,
      links: [{ href: "/legal/delivery-returns", label: "Delivery & returns policy" }],
    },
    {
      id: "custom-color",
      keywords: [
        "custom color",
        "color code",
        "ral",
        "color matching",
        "match color",
        "paint chip",
        "different color",
        "own color",
      ],
      text: "On products with color options, choose White, Black or Custom color. Custom color lets you choose one of our colors, pick any color on the color wheel, or type a color code (e.g. RAL 5015) or notes. Each listed color has its own price; colors not on the list are made to order at the product's highest color price. Custom colors are confirmed by our team before production, and on-screen colors are approximate.",
    },
    {
      id: "bulk",
      keywords: [
        "bulk",
        "wholesale",
        "discount",
        "project pricing",
        "quotation",
        "quote",
        "large order",
        "volume",
        "contractor price",
        "dealer price",
      ],
      text: "Yes — for projects and large volumes, send us a quote request and our sales team will reply with pricing.",
      links: [{ href: "/request-quote", label: "Request a quote" }],
    },
    {
      id: "inspection",
      keywords: [
        "inspection",
        "site visit",
        "site inspection",
        "assess",
        "assessment",
        "survey",
        "ocular",
        "free inspection",
      ],
      text: `Yes, our site inspection and project quotation are free. Our team visits your site, checks the surface and recommends the right system and quantities. Book online or call ${phones}.`,
      links: [{ href: "/book-inspection", label: "Book a free site inspection" }],
    },
    {
      id: "services",
      keywords: [
        "service",
        "services",
        "apply",
        "applicator",
        "install",
        "installation",
        "contractor",
        "labor",
        "you do the work",
        "waterproofing service",
        "painting service",
        "anti corrosion",
      ],
      text: `Besides manufacturing, CPPMI applies paint and waterproofing for buildings (walls and floors), tanks and steel structures. Waterproofing: ${profile.services.Waterproofing.join(", ").toLowerCase()}. Anti-corrosion: ${profile.services["Anti-corrosion"].join(", ").toLowerCase()}. Inspection and quotation are free.`,
      links: [
        { href: "/services", label: "Our services" },
        { href: "/book-inspection", label: "Book a free site inspection" },
      ],
    },
    {
      id: "agent",
      keywords: [
        "agent",
        "become an agent",
        "commission",
        "refer",
        "referral",
        "partner",
        "dealer",
        "reseller",
        "distributor",
        "sideline",
        "raket",
      ],
      text: "Join the COVERALL Agent Program: refer waterproofing projects to us — our team inspects, quotes and does the work, and you earn a commission when the project goes ahead. It's free to join, with no stock to buy.",
      links: [{ href: "/agents", label: "Become an Agent" }],
    },
    {
      id: "about",
      keywords: [
        "about",
        "company",
        "who are you",
        "cppmi",
        "coverall",
        "history",
        "founded",
        "since",
        "owner",
        "family",
        "employees",
        "manufacturer",
        "made in",
      ],
      text: `${profile.about[0]} ${profile.about[1]}`,
      links: [
        { href: "/about", label: "About us" },
        { href: profile.pdf.href, label: "Company profile (PDF)" },
      ],
    },
    {
      id: "mission",
      keywords: ["mission", "vision", "values"],
      text: `Mission: ${profile.mission.join(" ")} Vision: ${profile.vision}`,
      links: [{ href: "/about", label: "About us" }],
    },
    {
      id: "clients",
      keywords: [
        "clients",
        "client",
        "projects",
        "portfolio",
        "past work",
        "references",
        "sm",
        "robinsons",
        "experience",
      ],
      text: `Our clients include ${profile.clients.slice(0, 10).join(", ")} and more — over ${site.clientAccounts} accounts.`,
      links: [{ href: "/projects", label: "Our projects" }],
    },
    {
      id: "location",
      keywords: [
        "location",
        "address",
        "located",
        "where are you",
        "office",
        "map",
        "directions",
        "saan",
      ],
      text: `Our plant and office: ${site.address.full}.`,
      links: [{ href: "/contact", label: "Contact & map" }],
    },
    {
      id: "contact",
      keywords: [
        "contact",
        "phone",
        "number",
        "call",
        "email",
        "mobile",
        "viber",
        "whatsapp",
        "text",
        "sms",
        "messenger",
        "facebook",
      ],
      text: `Landline: ${phones}. Mobile (call, text or WhatsApp): ${site.contact.mobiles.map((m) => m.display).join(" / ")}. Email: ${site.contact.email}.`,
      links: [{ href: "/contact", label: "Contact us" }],
    },
    {
      id: "tds",
      keywords: [
        "tds",
        "data sheet",
        "datasheet",
        "technical data",
        "specification",
        "specs",
        "msds",
        "sds",
        "safety data",
      ],
      text: "Products with a data sheet have a “Technical Data Sheet” button on their page, and all sheets are on our Technical Data Sheets page. Ask me about a product (e.g. “EP46 drying time”) and I'll check its sheet.",
      links: [{ href: "/technical-data-sheets", label: "Technical Data Sheets" }],
    },
    {
      id: "minimum",
      keywords: ["minimum order", "minimum", "moq", "smallest"],
      text:
        settings.minimumOrderCentavos > 0
          ? `The minimum order online is ${formatPHPCompact(settings.minimumOrderCentavos)}.`
          : "There is no minimum order online — you can order a single gallon or bag.",
    },
  ];
}

export async function getChatKnowledge(): Promise<ChatKnowledge> {
  const [products, entries] = await Promise.all([getChatProducts(), buildEntries()]);
  return {
    products,
    tds: tdsFacts,
    entries,
    contact: {
      phones: site.contact.telephones.map((t) => t.display),
      mobiles: site.contact.mobiles.map((m) => m.display),
      email: site.contact.email,
      address: site.address.full,
      hours: site.hours.display,
    },
    paintSystems: paintSystems.map((s) => ({
      title: s.title,
      surface: s.surface,
      codes: s.steps.map((x) => x.code),
      keywords: SYSTEM_KEYWORDS[s.surface] ?? [],
    })),
  };
}
