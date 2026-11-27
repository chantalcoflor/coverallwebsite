import { describe, expect, it } from "vitest";

import {
  addLine,
  cartCount,
  cartSubtotal,
  lineIdFor,
  MAX_LINE_QUANTITY,
  setLineQuantity,
  type NewCartLine,
} from "@/lib/cart/lines";
import type { ProductCard } from "@/lib/catalog";
import { applyFilters, filtersToParams, matchesQuery, parseFilters } from "@/lib/catalog-filter";
import { contactSchema, inspectionSchema, quoteSchema } from "@/lib/forms/schemas";
import { sniffMime } from "@/lib/uploads";

const base: NewCartLine = {
  productId: "p1",
  variantId: "v-custom",
  slug: "c-rp100-roofing-paint",
  code: "C-RP100",
  name: "Roofing Paint",
  unit: "gal",
  variantKind: "CUSTOM",
  variantName: "Custom Color",
  colorName: "Spanish Red",
  colorHex: "#9b2d20",
  customColorCode: null,
  unitPriceCentavos: 110_000,
};

describe("cart lines", () => {
  it("merges the same product + color and keeps other colors separate", () => {
    let lines = addLine([], base, 2);
    lines = addLine(lines, { ...base, colorName: "spanish  red" }, 1); // same color, different spacing/case
    expect(lines).toHaveLength(1);
    expect(lines[0]?.quantity).toBe(3);

    lines = addLine(lines, { ...base, colorName: "SM Blue" }, 1);
    lines = addLine(
      lines,
      {
        ...base,
        variantId: "v-white",
        variantKind: "WHITE",
        colorName: "White",
        unitPriceCentavos: 75_000,
      },
      4,
    );
    expect(lines).toHaveLength(3);
    expect(cartCount(lines)).toBe(8);
    expect(cartSubtotal(lines)).toBe(3 * 110_000 + 110_000 + 4 * 75_000);
  });

  it("treats a typed color code as its own line", () => {
    expect(lineIdFor({ ...base, colorName: null, customColorCode: "RAL 5015" })).not.toBe(
      lineIdFor({ ...base, colorName: null, customColorCode: "RAL 5012" }),
    );
  });

  it("clamps quantities to 1…999", () => {
    const lines = addLine([], base, 5000);
    expect(lines[0]?.quantity).toBe(MAX_LINE_QUANTITY);
    const id = lines[0]!.lineId;
    expect(setLineQuantity(lines, id, 0)[0]?.quantity).toBe(1);
    expect(setLineQuantity(lines, id, Number.NaN)[0]?.quantity).toBe(1);
  });
});

function card(p: Partial<ProductCard> & Pick<ProductCard, "slug" | "name">): ProductCard {
  return {
    id: p.slug,
    code: null,
    unit: "gal",
    shortDescription: null,
    category: { slug: "latex", name: "Latex Paints" },
    isQuoteOnly: false,
    isAvailable: true,
    isFeatured: false,
    hasColorSwatches: false,
    hasTds: false,
    tdsUrl: null,
    colorCount: 0,
    minPriceCentavos: 100_00,
    priceLabel: "₱100",
    imageUrl: null,
    sortOrder: 0,
    ...p,
  };
}

describe("shop filters", () => {
  const products = [
    card({
      slug: "a",
      name: "Roofing Paint",
      code: "C-RP100",
      minPriceCentavos: 75_000,
      hasTds: true,
    }),
    card({
      slug: "b",
      name: "Epoxy Primer",
      code: "C-EP46",
      category: { slug: "epoxy-primers", name: "Epoxy" },
      minPriceCentavos: 50_000,
    }),
    card({
      slug: "c",
      name: "Silica Sand",
      isQuoteOnly: true,
      minPriceCentavos: null,
      priceLabel: null,
    }),
  ];

  it("searches by code with or without the C- prefix", () => {
    expect(matchesQuery(products[0]!, "rp100")).toBe(true);
    expect(matchesQuery(products[0]!, "C-RP100")).toBe(true);
    expect(matchesQuery(products[0]!, "roof paint")).toBe(true);
    expect(matchesQuery(products[0]!, "epoxy")).toBe(false);
  });

  it("filters by category, availability and data sheet", () => {
    const f = parseFilters(new URLSearchParams("category=epoxy-primers"));
    expect(applyFilters(products, f).map((p) => p.slug)).toEqual(["b"]);
    expect(
      applyFilters(products, parseFilters(new URLSearchParams("show=quote"))).map((p) => p.slug),
    ).toEqual(["c"]);
    expect(
      applyFilters(products, parseFilters(new URLSearchParams("tds=1"))).map((p) => p.slug),
    ).toEqual(["a"]);
  });

  it("sorts by price with quote-only items last", () => {
    const asc = applyFilters(products, parseFilters(new URLSearchParams("sort=price-asc")));
    expect(asc.map((p) => p.slug)).toEqual(["b", "a", "c"]);
    const desc = applyFilters(products, parseFilters(new URLSearchParams("sort=price-desc")));
    expect(desc.map((p) => p.slug)).toEqual(["a", "b", "c"]);
  });

  it("ignores unknown params and round-trips to the URL", () => {
    const f = parseFilters(new URLSearchParams("sort=bogus&show=nope&q=roof"));
    expect(f.sort).toBe("featured");
    expect(f.availability).toBe("all");
    expect(filtersToParams(f).toString()).toBe("q=roof");
  });
});

describe("form schemas", () => {
  const contact = {
    name: "Juan dela Cruz",
    email: "juan@example.com",
    phone: "0917 123 4567",
    consent: true,
  };

  it("requires consent", () => {
    expect(contactSchema.safeParse({ ...contact, message: "Hello there team" }).success).toBe(true);
    expect(
      contactSchema.safeParse({ ...contact, consent: false, message: "Hello there team" }).success,
    ).toBe(false);
  });

  it("rejects bad phone numbers", () => {
    expect(
      contactSchema.safeParse({ ...contact, phone: "call me", message: "Hello there team" })
        .success,
    ).toBe(false);
  });

  it("contact needs an email or a phone number — either one is enough", () => {
    const base = { name: "Juan", consent: true, message: "Do you deliver to Batangas?" };
    expect(contactSchema.safeParse({ ...base, email: "juan@example.com", phone: "" }).success).toBe(
      true,
    );
    expect(contactSchema.safeParse({ ...base, email: "", phone: "0917 123 4567" }).success).toBe(
      true,
    );
    const neither = contactSchema.safeParse({ ...base, email: "", phone: "" });
    expect(neither.success).toBe(false);
    expect(neither.error?.issues[0]?.message).toMatch(/email or mobile/);
  });

  it("accepts an inspection with blank optional fields", () => {
    const r = inspectionSchema.safeParse({
      ...contact,
      projectAddress: "Brgy. Calubcob, Naic, Cavite",
      projectType: "Roof deck waterproofing",
      approxAreaSqm: "",
      preferredDate: "",
    });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.approxAreaSqm).toBeUndefined();
  });

  it("needs at least one quote item with a whole quantity", () => {
    expect(quoteSchema.safeParse({ ...contact, items: [] }).success).toBe(false);
    expect(
      quoteSchema.safeParse({ ...contact, items: [{ productName: "C-RP100", quantity: "2.5" }] })
        .success,
    ).toBe(false);
    expect(
      quoteSchema.safeParse({ ...contact, items: [{ productName: "C-RP100", quantity: "20" }] })
        .success,
    ).toBe(true);
  });
});

describe("upload type sniffing", () => {
  const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]);
  it("detects allowed types from magic bytes", () => {
    expect(sniffMime(bytes(0xff, 0xd8, 0xff))).toBe("image/jpeg");
    expect(sniffMime(bytes(0x89, 0x50, 0x4e, 0x47))).toBe("image/png");
    expect(sniffMime(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))).toBe("image/webp");
    expect(sniffMime(new TextEncoder().encode("%PDF-1.7"))).toBe("application/pdf");
  });
  it("rejects everything else, even with a misleading name", () => {
    expect(sniffMime(new TextEncoder().encode("<script>alert(1)</script>"))).toBeNull();
    expect(sniffMime(bytes(0x4d, 0x5a))).toBeNull(); // .exe
  });
});
