import { describe, expect, it } from "vitest";

import {
  answer,
  codeKey,
  normalize,
  type ChatKnowledge,
  type ChatProduct,
} from "@/lib/chat/engine";

const product = (
  p: Partial<ChatProduct> & Pick<ChatProduct, "code" | "name" | "slug">,
): ChatProduct => ({
  category: "Latex Paints",
  unit: "gal",
  shortDescription: null,
  isQuoteOnly: false,
  minPriceCentavos: 100_000,
  maxPriceCentavos: 100_000,
  colorPrices: [],
  hasColors: false,
  customPriceCentavos: null,
  coverageSqmPerUnit: null,
  tdsUrl: null,
  ...p,
});

const k: ChatKnowledge = {
  products: [
    product({
      code: "C-RP100",
      name: "Roofing Paint",
      slug: "c-rp100-roofing-paint",
      shortDescription: "Acrylic roofing paint for metal and GI roofs.",
      minPriceCentavos: 75_000,
      maxPriceCentavos: 110_000,
      hasColors: true,
      customPriceCentavos: 110_000,
      coverageSqmPerUnit: 25,
      tdsUrl: "/docs/tds/coverall-rp100-tds.pdf",
      colorPrices: [
        { name: "White", priceCentavos: 90_000 },
        { name: "Black", priceCentavos: 86_000 },
        { name: "Spanish Red", priceCentavos: 75_000 },
        { name: "Red", priceCentavos: 110_000 },
      ],
    }),
    product({
      code: "C-PU 202F",
      name: "Polyurethane Topcoat",
      slug: "c-pu-202f",
      minPriceCentavos: 220_000,
      maxPriceCentavos: 220_000,
    }),
    product({
      code: "C-PU 202M",
      name: "Polyurethane Topcoat Matte",
      slug: "c-pu-202m",
      minPriceCentavos: 225_000,
      maxPriceCentavos: 225_000,
    }),
    product({
      code: "C-SK500",
      name: "Fiber Sealant",
      slug: "c-sk500",
      isQuoteOnly: true,
      minPriceCentavos: null,
      maxPriceCentavos: null,
    }),
    product({
      code: "C-EP46",
      name: "Epoxy Primer",
      slug: "c-ep46",
      minPriceCentavos: 145_000,
      maxPriceCentavos: 145_000,
    }),
  ],
  tds: [
    {
      codes: ["C-RP100"],
      title: "Acrylic Roofing Paint",
      file: "coverall-rp100-tds.pdf",
      specs: [
        "Drying Time — To Touch 30 minutes",
        "Drying Time — To Recoat 4–5 hours",
        "Suitable Cleaner & Thinner Water",
        "Packaging 4 L Gallon, 16 L Pail",
      ],
    },
  ],
  entries: [
    {
      id: "payment",
      keywords: ["pay", "payment", "gcash"],
      text: "You can pay by GCash, card or bank transfer.",
    },
    { id: "agent", keywords: ["agent", "commission"], text: "Join the COVERALL Agent Program." },
  ],
  contact: {
    phones: ["(02) 8664-8860"],
    mobiles: ["+63 917 362 4701"],
    email: "hello@example.com",
    address: "Naic, Cavite",
  },
  paintSystems: [
    {
      title: "Concrete roof deck waterproofing",
      surface: "concrete-roof",
      keywords: ["roof deck", "leak", "leaking"],
      codes: ["C-RP100"],
    },
  ],
};

describe("chat assistant", () => {
  it("normalizes product codes however they are typed", () => {
    expect(normalize("c-rp100")).toBe("rp100");
    expect(normalize("RP 100")).toBe("rp100");
    expect(codeKey("C-PU 202F")).toBe("pu202f");
  });

  it("gives the fixed delivery-time answer", () => {
    for (const q of [
      "How long is delivery?",
      "When will my order arrive?",
      "ilang araw bago dumating ang order?",
    ]) {
      expect(answer(q, k).text, q).toMatch(
        /depends on the weather, the quantity of your order and our production/,
      );
    }
  });

  it("prices by color, with the off-list color price", () => {
    const a = answer("how much is rp100", k);
    expect(a.text).toContain("Spanish Red: ₱750");
    expect(a.text).toContain("White: ₱900");
    expect(a.text).toContain("Any other color");
    expect(a.links[0]?.href).toBe("/shop/c-rp100-roofing-paint");
  });

  it("matches the longest product code (PU 202F vs PU 202M)", () => {
    expect(answer("price of C-PU 202F", k).text).toContain("₱2,200");
    expect(answer("pu202m price", k).text).toContain("₱2,250");
  });

  it("answers from the data sheet and computes coverage", () => {
    expect(answer("RP100 drying time", k).text).toContain("4–5 hours");
    expect(answer("what thinner for roofing paint", k).text).toContain("Water");
    expect(answer("how many gallons of RP100 for 100 sqm", k).text).toContain("about 8 gal");
  });

  it("says it doesn't know when the data sheet lacks the detail", () => {
    const a = answer("EP46 drying time", k);
    expect(a.unknown).toBe(true);
    expect(a.text).toMatch(/don't have/);
  });

  it("quote-only products point to a quotation", () => {
    expect(answer("price of SK500", k).text).toMatch(/quotation/);
  });

  it("recommends a paint system", () => {
    const a = answer("What do you recommend for a leaking roof deck?", k);
    expect(a.text).toMatch(/Concrete roof deck waterproofing/i);
    expect(a.links.some((l) => l.href === "/book-inspection")).toBe(true);
  });

  it("answers policy questions and says sorry for anything else", () => {
    expect(answer("Can I pay with GCash?", k).text).toMatch(/GCash/);
    expect(answer("How do I become an agent?", k).text).toMatch(/Agent Program/);
    const u = answer("What is the meaning of life?", k);
    expect(u.unknown).toBe(true);
    expect(u.text).toMatch(/Sorry, I don't have the answer/);
    expect(u.links.map((l) => l.label)).toEqual(expect.arrayContaining(["Email us", "Call us"]));
  });

  it("answers office hours from the site settings, or says it doesn't know", () => {
    expect(
      answer("What are your office hours?", {
        ...k,
        contact: { ...k.contact, hours: "Monday to Saturday, 7:00 AM – 4:00 PM" },
      }).text,
    ).toMatch(/Monday to Saturday, 7:00 AM – 4:00 PM/);
    const a = answer("What are your office hours?", k);
    expect(a.unknown).toBe(true);
    expect(a.text).toMatch(/office hours/);
  });

  it("recognises short codes without the C- prefix", () => {
    expect(answer("ep46 price", k).text).toContain("₱1,450");
  });

  it("greets and offers starter questions", () => {
    expect(answer("hello", k).suggestions?.length).toBeGreaterThan(2);
  });
});

describe("data sheet facts (src/data/tds-facts.ts)", async () => {
  const { tdsFacts } = await import("@/data/tds-facts");
  const { products } = await import("@/data/catalog");
  const codes = new Set(products.map((p) => p.code));

  it("covers every sheet and maps to real catalog products", () => {
    expect(tdsFacts.length).toBe(32);
    for (const t of tdsFacts) for (const c of t.codes) expect(codes.has(c), c).toBe(true);
  });

  it("keeps letterhead debris and the hidden email out", () => {
    const all = JSON.stringify(tdsFacts);
    expect(all).not.toMatch(/yahoo|gmail|Telino|COYERALL|bmyphron|mphon3/i);
  });

  it("leaves out the unconfirmed RP100 recoat time", () => {
    const rp = tdsFacts.find((t) => t.codes.includes("C-RP100"))!;
    expect(rp.specs.join(" ")).not.toMatch(/45 hours/);
    expect(rp.specs.join(" ")).toMatch(/To Touch 30 minutes/);
  });
});
