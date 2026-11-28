/**
 * "Message us" auto-answer assistant — pure answer engine (no network, no AI service).
 *
 * It only answers from CPPMI's own material: the product catalog / price list (live from
 * the database), the Technical Data Sheets (src/data/tds-facts.ts), the company profile and
 * the store's published policies. When nothing matches well enough it says so and offers
 * the email / phone / contact-form options instead of guessing.
 */

export interface ChatLink {
  href: string;
  label: string;
}

export interface ChatAnswer {
  text: string;
  links: ChatLink[];
  /** true when the assistant could not answer (UI nudges towards a human) */
  unknown?: boolean;
  /** Follow-up questions the UI can offer as buttons */
  suggestions?: string[];
}

/** One sellable product, as the assistant needs it (built from the live catalog). */
export interface ChatProduct {
  code: string | null;
  name: string;
  slug: string;
  category: string;
  unit: string;
  shortDescription: string | null;
  isQuoteOnly: boolean;
  /** Lowest / highest price in centavos (null → quote only) */
  minPriceCentavos: number | null;
  maxPriceCentavos: number | null;
  /** White / Black / named colors with their own price (centavos) when they differ */
  colorPrices: { name: string; priceCentavos: number | null }[];
  hasColors: boolean;
  /** Price for colors not on the list (Custom Color variant) */
  customPriceCentavos: number | null;
  coverageSqmPerUnit: number | null;
  tdsUrl: string | null;
}

/** Facts read from a Technical Data Sheet (verified against the PDF). */
export interface TdsFacts {
  /** Catalog product codes this sheet covers, e.g. ["C-RP100"] */
  codes: string[];
  title: string;
  file: string;
  description?: string;
  uses?: string;
  surfacePreparation?: string;
  application?: string;
  /** Spec table rows, label → value as printed (e.g. "Drying time — to touch": "30 minutes") */
  specs: string[];
}

/** A free-text knowledge entry (policies, company profile, services…). */
export interface KnowledgeEntry {
  id: string;
  /** Words/phrases that strongly identify the topic */
  keywords: string[];
  text: string;
  links?: ChatLink[];
}

export interface ChatKnowledge {
  products: ChatProduct[];
  tds: TdsFacts[];
  entries: KnowledgeEntry[];
  contact: { phones: string[]; mobiles: string[]; email: string; address: string; hours?: string };
  paintSystems: { title: string; surface: string; keywords: string[]; codes: string[] }[];
}

// ── text helpers ─────────────────────────────────────────────────────────

const STOP = new Set(
  "a an the of to for and or is are do does did can could i we you your my me it its this that these those what which how much many in on at by with from be have has please po ba ang ng sa mga yung ko kayo niyo nyo na pa lang ka ano about there their they them any some get got".split(
    " ",
  ),
);

/** Lower-case, strip accents/punctuation, unify product codes ("RP 100" → "rp100"). */
export function normalize(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/\bc[\s-]+(?=[a-z]{0,4}\s?\d)/g, "") // "c-rp100" / "c rp100" → "rp100"
    .replace(/\b([a-z]{1,4})[\s-]+(\d{2,4}[a-z]{0,3})\b/g, "$1$2") // "rp 100", "pu-202f" → "rp100", "pu202f"
    .replace(/[^a-z0-9#₱.\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokens(s: string): string[] {
  return normalize(s)
    .split(" ")
    .map((t) => t.replace(/^\.+|\.+$/g, ""))
    .filter((t) => t && !STOP.has(t));
}

/** Product code as users type it: "C-PU 202F" → "pu202f". */
export function codeKey(code: string): string {
  return normalize(code.replace(/^C[\s-]+/i, "")).replace(/\s+/g, "");
}

const peso = (centavos: number) =>
  "₱" +
  (centavos / 100).toLocaleString("en-PH", {
    minimumFractionDigits: centavos % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });

const has = (q: string, re: RegExp) => re.test(q);

// ── intents ──────────────────────────────────────────────────────────────

const RE = {
  greeting:
    /^(hi+|hello|hey|good (morning|afternoon|evening|day)|magandang (umaga|hapon|gabi)|kumusta|musta|yo)\b[\s!.?]*$/,
  thanks: /^(thanks?|thank you|salamat|ty|ok(ay)?|great|nice|got it)\b[\s!.?]*/,
  human:
    /\b(human|real person|agent|staff|someone|talk to|speak to|call (you|u)|contact|phone|number|email|e-mail|viber|whatsapp|messenger|hotline|landline|mobile)\b/,
  deliveryTime:
    /\b(how long|how many days|when (will|can|would)|lead ?time|delivery (time|date|schedule)|arriv|eta|ilang araw|kailan|gaano katagal|turnaround|how soon|ready by|processing time)\b/,
  price: /\b(price|prices|cost|costs|how much|magkano|presyo|halaga|rate|per gallon|per pail)\b/,
  colors: /\b(colou?rs?|kulay|shade|shades|tint)\b/,
  coverage:
    /\b(coverage|cover|covers|how many (gallons?|pails?|liters?)|ilang gallon|sqm|square met|sq\.? ?m|area)\b/,
  drying: /\b(dry|drying|dries|recoat|cure|cured|curing|tuyo)\b/,
  thinner: /\b(thinn?er|thin|dilute|reducer|solvent|cleaner|clean up|cleanup)\b/,
  mixing: /\b(mix|mixing|ratio|part a|part b|catalyst|component|components|pot ?life)\b/,
  packaging: /\b(pack|packaging|size|sizes|pail|gallon size|liters?|container)\b/,
  shelf: /\b(shelf|storage|store it|expire|expiry|expiration)\b/,
  surfacePrep:
    /\b(surface prep|preparation|prepare|before (painting|applying)|primer needed|need (a )?primer|clean the surface)\b/,
  application: /\b(apply|application|how to use|brush|roller|spray|airless|coats?|method)\b/,
  uses: /\b(use(d|s)? for|good for|suitable|recommended for|where (can|to) use|para saan|purpose|what is)\b/,
  tds: /\b(tds|data ?sheet|technical|spec|specs|specification)\b/,
  recommend:
    /\b(recommend|suggest|best|what (paint|product|coating) (for|should)|which (paint|product|coating)|ano (ang|pang) (pintura|gamit)|leak|leaking|tulo|tumutulo)\b/,
};

// ── product matching ─────────────────────────────────────────────────────

function findProducts(q: string, products: ChatProduct[]): ChatProduct[] {
  const nq = normalize(q);
  const compact = nq.replace(/\s+/g, "");
  const byCode = products.filter((p) => {
    if (!p.code) return false;
    const k = codeKey(p.code);
    return (
      (k.length >= 3 && new RegExp(`(^|[^a-z0-9])${k}([^a-z0-9]|$)`).test(nq)) ||
      (k.length >= 5 && compact.includes(k))
    );
  });
  if (byCode.length) {
    // prefer the longest code match ("pu202f" over "pu202")
    const best = Math.max(...byCode.map((p) => codeKey(p.code!).length));
    return byCode.filter((p) => codeKey(p.code!).length === best);
  }
  const qt = new Set(tokens(q));
  // A word that appears in only one product name ("thermoblock", "sealkote") identifies it
  const df = new Map<string, number>();
  for (const p of products)
    for (const t of new Set(tokens(p.name))) df.set(t, (df.get(t) ?? 0) + 1);
  const scored = products
    .map((p) => {
      const nt = tokens(p.name).filter((t) => t.length > 2);
      const hits = nt.filter((t) => qt.has(t) || qt.has(t.replace(/s$/, "")));
      const unique = hits.some((t) => t.length >= 5 && df.get(t) === 1);
      return {
        p,
        hit: hits.length + (unique ? 2 : 0),
        ratio: nt.length ? hits.length / nt.length : 0,
        unique,
      };
    })
    .filter((s) => s.hit > 0 && (s.unique || s.ratio >= 0.99 || (s.hit >= 2 && s.ratio >= 0.6)));
  if (!scored.length) return [];
  const top = Math.max(...scored.map((s) => s.ratio * 10 + s.hit));
  return scored.filter((s) => s.ratio * 10 + s.hit === top).map((s) => s.p);
}

const productLink = (p: ChatProduct): ChatLink => ({
  href: `/shop/${p.slug}`,
  label: `${p.code ? p.code + " " : ""}${p.name}`,
});

function priceText(p: ChatProduct): string {
  if (p.isQuoteOnly || p.minPriceCentavos === null)
    return `${label(p)} is sold by quotation. Send us a quote request and our sales team will reply with pricing.`;
  const unit = p.unit;
  const named = p.colorPrices.filter((c) => c.priceCentavos !== null);
  if (named.length && new Set(named.map((c) => c.priceCentavos)).size > 1) {
    const groups = new Map<number, string[]>();
    for (const c of named)
      groups.set(c.priceCentavos!, [...(groups.get(c.priceCentavos!) ?? []), c.name]);
    const lines = [...groups.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([c, names]) => `${names.join(", ")}: ${peso(c)}`);
    const custom =
      p.customPriceCentavos !== null
        ? ` Any other color (from the color wheel or a color code): ${peso(p.customPriceCentavos)}.`
        : "";
    return `${label(p)} prices per ${unit} (VAT included) depend on the color — ${lines.join("; ")}.${custom}`;
  }
  const range =
    p.minPriceCentavos === p.maxPriceCentavos || p.maxPriceCentavos === null
      ? peso(p.minPriceCentavos)
      : `${peso(p.minPriceCentavos)} – ${peso(p.maxPriceCentavos)}`;
  return `${label(p)} is ${range} per ${unit}, VAT included.`;
}

const label = (p: ChatProduct) => (p.code ? `${p.code} ${p.name}` : p.name);

function tdsFor(p: ChatProduct, tds: TdsFacts[]): TdsFacts | undefined {
  return p.code ? tds.find((t) => t.codes.includes(p.code!)) : undefined;
}

function specLines(t: TdsFacts, re: RegExp): string[] {
  return t.specs.filter((line) => re.test(line.toLowerCase()));
}

/** Answer a question about one product. */
function productAnswer(q: string, p: ChatProduct, k: ChatKnowledge): ChatAnswer {
  const t = tdsFor(p, k.tds);
  const links: ChatLink[] = [productLink(p)];
  if (p.tdsUrl) links.push({ href: p.tdsUrl, label: "Technical Data Sheet (PDF)" });
  const fromSheet = (lines: string[], what: string): ChatAnswer =>
    lines.length
      ? { text: `${label(p)} — ${what} (from the data sheet): ${lines.join("; ")}.`, links }
      : dontKnow(k, `I don't have the ${what} for ${label(p)}.`, links);

  if (has(q, RE.coverage)) {
    const area = Number(
      /(\d[\d,.]*)\s*(sq|square|sqm|m2|m²)/.exec(normalize(q))?.[1]?.replace(/,/g, ""),
    );
    if (p.coverageSqmPerUnit) {
      const coats = Number(/(\d)\s*coats?/.exec(normalize(q))?.[1]) || 2;
      const est =
        area > 0
          ? ` For ${area.toLocaleString("en-PH")} sqm at ${coats} coat${coats > 1 ? "s" : ""} you need about ${Math.ceil((area * coats) / p.coverageSqmPerUnit)} ${p.unit}.`
          : "";
      return {
        text: `${label(p)} covers about ${p.coverageSqmPerUnit} sqm per ${p.unit} per coat on a smooth, primed surface (data sheet rate).${est} Rough or porous surfaces need more — our team can confirm during a free site inspection.`,
        links,
      };
    }
    if (t) return fromSheet(specLines(t, /coverage|coats/), "coverage");
    return dontKnow(k, `I don't have a coverage rate for ${label(p)}.`, links);
  }
  if (has(q, RE.price)) return { text: priceText(p), links };
  if (has(q, RE.colors)) {
    if (!p.hasColors)
      return {
        text: `${label(p)} doesn't have color options on the website.${t && specLines(t, /^colou?rs?\b/).length ? ` The data sheet says: ${specLines(t, /^colou?rs?\b/).join("; ")}.` : ""}`,
        links,
      };
    const names = p.colorPrices.map((c) => c.name);
    return {
      text: `${label(p)} comes in ${names.join(", ")}. You can also pick any other color on the color wheel or give us a color code — custom colors are confirmed by our team before production.`,
      links,
    };
  }
  if (t) {
    if (has(q, RE.drying))
      return fromSheet(
        specLines(
          t,
          /drying|dry time|surface dry|hard dry|recoat|overcoat|over coating|cure|to touch|to handle/,
        ),
        "drying time",
      );
    if (has(q, RE.thinner))
      return fromSheet(specLines(t, /thinner|cleaner|reducer/), "thinner / cleaner");
    if (has(q, RE.mixing))
      return fromSheet(specLines(t, /mix|component|pot life|ratio/), "mixing details");
    if (has(q, RE.packaging)) return fromSheet(specLines(t, /packag/), "packaging");
    if (has(q, RE.shelf)) return fromSheet(specLines(t, /shelf|storage/), "shelf life");
    if (has(q, RE.surfacePrep))
      return t.surfacePreparation
        ? {
            text: `${label(p)} — surface preparation (from the data sheet): ${t.surfacePreparation}`,
            links,
          }
        : dontKnow(k, `I don't have surface preparation details for ${label(p)}.`, links);
    if (has(q, RE.application))
      return t.application || specLines(t, /coats|application|equipment/).length
        ? {
            text: `${label(p)} — application (from the data sheet): ${[t.application, specLines(t, /recommended coats|equipment/).join("; ")].filter(Boolean).join(" ")}`,
            links,
          }
        : dontKnow(k, `I don't have application details for ${label(p)}.`, links);
    if (has(q, RE.tds)) return { text: `Here is the Technical Data Sheet for ${label(p)}.`, links };
  } else if (
    [RE.drying, RE.thinner, RE.mixing, RE.packaging, RE.shelf, RE.surfacePrep, RE.tds].some((r) =>
      has(q, r),
    )
  ) {
    return dontKnow(k, `I don't have a data sheet for ${label(p)} yet.`, links);
  }
  // general: what is it / uses / summary
  const desc = t?.description ?? p.shortDescription ?? "";
  const uses = t?.uses ? ` Recommended for: ${t.uses}` : "";
  return {
    text: `${label(p)}: ${desc}${uses} ${priceText(p)}`.replace(/\s+/g, " ").trim(),
    links,
    suggestions: [
      `${p.code ?? p.name} coverage`,
      ...(t ? [`${p.code ?? p.name} drying time`] : []),
      ...(p.hasColors ? [`${p.code ?? p.name} colors`] : []),
    ],
  };
}

// ── fallback ─────────────────────────────────────────────────────────────

function contactLinks(k: ChatKnowledge): ChatLink[] {
  return [
    { href: "/contact#message", label: "Send us a message" },
    { href: `mailto:${k.contact.email}`, label: "Email us" },
    { href: `tel:${k.contact.phones[0]?.replace(/[^\d+]/g, "") ?? ""}`, label: "Call us" },
  ];
}

export function dontKnow(k: ChatKnowledge, lead = "", extra: ChatLink[] = []): ChatAnswer {
  return {
    text: `${lead ? `Sorry — ${/^I\b/.test(lead) ? lead : lead.charAt(0).toLowerCase() + lead.slice(1)}` : "Sorry, I don't have the answer to that."} Our team can help — email ${k.contact.email} or call ${k.contact.phones.join(" / ")}.`,
    links: [...extra, ...contactLinks(k)],
    unknown: true,
  };
}

// ── main entry ───────────────────────────────────────────────────────────

export const STARTER_QUESTIONS = [
  "How long is delivery?",
  "How much is Roofing Paint RP100?",
  "What do you recommend for a leaking roof deck?",
  "How can I pay?",
  "How do I become an agent?",
];

export function answer(question: string, k: ChatKnowledge): ChatAnswer {
  const raw = question.trim().slice(0, 500);
  const q = normalize(raw);
  if (!q)
    return {
      text: "Ask me about our products, prices, delivery or services.",
      links: [],
      suggestions: STARTER_QUESTIONS,
    };

  if (RE.greeting.test(q))
    return {
      text: "Hi! I'm the COVERALL assistant. Ask me about our paints and coatings, prices, colors, coverage, delivery, payment or our services.",
      links: [],
      suggestions: STARTER_QUESTIONS,
    };
  if (RE.thanks.test(q) && q.split(" ").length <= 4)
    return { text: "You're welcome! Anything else I can help with?", links: [] };

  // Delivery time — fixed answer (client instruction)
  if (
    has(q, RE.deliveryTime) &&
    /deliver|ship|order|arriv|dating|padala|ready|pick ?up|eta|lead/.test(q)
  )
    return {
      text: "Delivery time depends on the weather, the quantity of your order and our production schedule. Our team will update you by email once your order is confirmed — for a specific date, please call or email us.",
      links: contactLinks(k),
    };

  const products = findProducts(raw, k.products);
  if (products.length === 1) return productAnswer(q, products[0]!, k);
  if (products.length > 1 && products.length <= 6)
    return {
      text: `I found ${products.length} products that match — which one do you mean?`,
      links: products.map(productLink),
      suggestions: products.map((p) => `${p.code ?? p.name}${has(q, RE.price) ? " price" : ""}`),
    };

  // "What should I use for…" → paint systems
  const sys = k.paintSystems
    .map((s) => ({ s, hit: s.keywords.filter((w) => q.includes(w)).length }))
    .filter((x) => x.hit > 0)
    .sort((a, b) => b.hit - a.hit)[0];
  if (sys && (has(q, RE.recommend) || has(q, /\b(paint|coat|waterproof|for (my|our|a|the))\b/))) {
    const names = sys.s.codes
      .map((c) => k.products.find((p) => p.code === c))
      .filter((p): p is ChatProduct => Boolean(p));
    return {
      text: `For ${sys.s.title.toLowerCase()}, our recommended system is: ${names.map((p, i) => `${i + 1}) ${label(p)}`).join(", ")}. For the right products and quantities for your site, book a free site inspection.`,
      links: [
        { href: `/paint-systems#${sys.s.surface}`, label: "See the full system" },
        { href: "/book-inspection", label: "Book a free site inspection" },
      ],
    };
  }

  // Opening hours (checked before the "location" entry, which would otherwise match "office")
  if (
    has(
      q,
      /\b(office hours|opening hours|business hours|open on|open today|open hours|what time|anong oras|bukas ba|open (on )?(saturday|sunday|weekends?))\b/,
    )
  )
    return k.contact.hours
      ? {
          text: `Our office and plant in Naic, Cavite are open ${k.contact.hours}. You can order on the website any time.`,
          links: contactLinks(k),
        }
      : dontKnow(k, "I don't have our office hours.");

  // Knowledge entries (policies, company profile, services…)
  const qt = tokens(raw);
  const scored = k.entries
    .map((e) => {
      let score = 0;
      for (const kw of e.keywords) {
        const nk = normalize(kw);
        if (
          nk.includes(" ")
            ? q.includes(nk)
            : qt.includes(nk) ||
              qt.includes(nk + "s") ||
              qt.some((t) => t.length > 4 && t.startsWith(nk))
        )
          score += nk.includes(" ") ? 3 : 2;
      }
      return { e, score };
    })
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score);
  if (scored.length) return { text: scored[0]!.e.text, links: scored[0]!.e.links ?? [] };

  if (has(q, RE.human))
    return {
      text: `You can reach our team at ${k.contact.phones.join(" / ")} (landline), ${k.contact.mobiles.join(" / ")} (mobile — call, text or WhatsApp) or ${k.contact.email}. Our plant is at ${k.contact.address}.`,
      links: contactLinks(k),
    };

  // A broad word ("epoxy", "primer", "waterproofing") → list the products it appears in
  const broad = qt.filter((t) => t.length >= 4 && !RE.price.test(t) && !RE.recommend.test(t));
  const loose = k.products.filter((p) =>
    tokens(`${p.name} ${p.category}`).some((t) => broad.includes(t) || broad.includes(t + "s")),
  );
  if (loose.length) {
    return {
      text:
        loose.length === 1
          ? `Did you mean ${label(loose[0]!)}?`
          : `${loose.length} products match. Here are some — tell me the name or code (e.g. RP100) for its price and details.`,
      links: [
        ...loose.slice(0, 6).map(productLink),
        ...(loose.length > 6
          ? [{ href: `/shop?q=${encodeURIComponent(broad[0] ?? "")}`, label: "See all matches" }]
          : []),
      ],
    };
  }
  if (has(q, RE.price))
    return dontKnow(
      k,
      "I couldn't tell which product you mean — try its name or code (e.g. RP100).",
      [{ href: "/shop", label: "Browse all products" }],
    );
  return dontKnow(k);
}
