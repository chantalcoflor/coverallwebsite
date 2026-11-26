/**
 * Technical Data Sheets supplied by the client (Nov 2026), cross-checked against the
 * Sept 1, 2026 price list. PDFs live in /public/docs/tds/ and are linked from product pages.
 *
 * status:
 *   "match"             — code + name agree with the price list
 *   "conflict"          — matches a priced product but the sheet disagrees on something
 *   "not-in-price-list" — product exists on a sheet but not in the price list (seed as Request a Quote)
 *
 * coverageSqmPerUnit is the CONSERVATIVE (low-end) per-coat figure from the sheet; it feeds
 * the coverage calculator. null → the sheet gives no usable single rate, calculator stays hidden.
 */
export type TdsStatus = "match" | "conflict" | "not-in-price-list";

export interface TechnicalDataSheet {
  /** File under /public/docs/tds/ */
  file: string;
  /** Code as printed on the sheet */
  sheetCode: string;
  /** Product title as printed on the sheet */
  sheetTitle: string;
  /** Matching price-list code, or null if not in the price list */
  priceListCode: string | null;
  /** Catalog products that link to this sheet (when it covers several) */
  productCodes?: string[];
  /** 2 = sheet shows Part A + Part B cans */
  parts?: 1 | 2;
  status: TdsStatus;
  coverageSqmPerUnit: number | null;
  coverageNote?: string;
  /** Issues for the client to confirm before go-live */
  notes: string[];
}

export const technicalDataSheets: TechnicalDataSheet[] = [
  {
    file: "coverall-pu-202f-tds.pdf",
    sheetCode: "PU 202F",
    sheetTitle: "Aliphatic Polyurethane Topcoat",
    priceListCode: "C-PU 202F",
    status: "conflict",
    coverageSqmPerUnit: 20,
    coverageNote: "20–22 sqm/gal at 3 mils DFT; 2–3 coats",
    notes: [
      'Sheet title misspells "Aliphatic" as "Alipathic".',
      "Page 3 spec table (density, 400–600% elongation, VOC, 70–85% volume solids) reads like a membrane's data and conflicts with page 2 (60% volume solids). Likely copied from PU 202WM.",
    ],
  },
  {
    file: "coverall-pu-202wm-tds.pdf",
    sheetCode: "PU 202WM",
    sheetTitle: "Polyurethane Liquid Membrane",
    priceListCode: null,
    status: "not-in-price-list",
    coverageSqmPerUnit: null,
    notes: [
      'Not in the price list. Price list has "C-PU 202W Polyurethane Topcoat Waterbased" and "C-PU 202M Polyurethane Topcoat Matte" — confirm whether 202WM is a separate waterproofing product (it reads as one).',
      'Spec table says "Component: 1" but lists a 4:1 mixing ratio and Part A/B flash points — appears copied from PU 202F, so coverage is not used.',
    ],
  },
  {
    file: "coverall-rp100-tds.pdf",
    sheetCode: "RP100",
    sheetTitle: "Acrylic Roofing Paint",
    priceListCode: "C-RP100",
    status: "match",
    coverageSqmPerUnit: 25,
    coverageNote: "25–30 sqm/gal at 3 mils; 2–3 coats",
    notes: [
      'Drying time "To Recoat: 45 hours" is probably a typo (4–5 hours?).',
      "Packaging: 4L gallon and 16L pail — price list only has gal.",
    ],
  },
  {
    file: "coverall-sealkote-911-tds.pdf",
    sheetCode: "Sealkote 911",
    sheetTitle: "All Weather Waterproofing Sealant",
    priceListCode: null,
    status: "not-in-price-list",
    coverageSqmPerUnit: null,
    coverageNote: "1–2.5 m² per LITER depending on porosity and thickness",
    notes: [
      'Matches the catalog-only item "Sealkote Waterproofing Sealant" (Request a Quote). Use code "Sealkote 911".',
    ],
  },
  {
    file: "coverall-sle-tds.pdf",
    sheetCode: "SLE",
    sheetTitle: "Self Levelling Epoxy Floor Coating",
    priceListCode: "C-SLE",
    status: "match",
    coverageSqmPerUnit: 8,
    coverageNote: "8.0 sqm/gal at 500 microns",
    notes: ['Pot life "60 mins at 75°F (24°F)" — should read 24°C.'],
  },
  {
    file: "coverall-t150-tds.pdf",
    sheetCode: "T150",
    sheetTitle: "Heat Insulation Coating (Thermoblock-150)",
    priceListCode: "C-T150",
    status: "conflict",
    coverageSqmPerUnit: null,
    coverageNote: "Rate varies by substrate; 2+ coats to a minimum 12 mils DFT",
    notes: [
      'Sheet says "Available only in white", but the price list offers swatches + Blue, Light Gray, Spanish Red, Super White.',
      "Sheet packaging is a 5 US gallon pail; price list unit is gal.",
    ],
  },
  {
    file: "coverall-tle-fg-tds.pdf",
    sheetCode: "TLE FG",
    sheetTitle: "Tank Lining Epoxy (food grade)",
    priceListCode: "C-TLE FG",
    status: "conflict",
    coverageSqmPerUnit: 8,
    coverageNote: "8.0 sqm/gal at 500 microns",
    notes: [
      'Sheet color is "White" only; price list offers Beige (low visco), Light Brown, Light Gray, Off White, White (low visco).',
      'Pot life "(24°F)" typo — should read 24°C.',
    ],
  },
  {
    file: "coverall-tr115-tds.pdf",
    sheetCode: "TR115",
    sheetTitle: "Epoxy Reducer",
    priceListCode: null,
    status: "not-in-price-list",
    coverageSqmPerUnit: null,
    notes: ['Not in the price list (closest is "C-TR100 Xylene – Clear", a different product).'],
  },
  {
    file: "coverall-wps-tds.pdf",
    sheetCode: "WPS",
    sheetTitle: "Acrylic Masonry Primer and Sealer",
    priceListCode: null,
    status: "not-in-price-list",
    coverageSqmPerUnit: null,
    notes: [
      'Not in the price list. Confirm it is distinct from "C-DPS101 Deep Penetrating Sealer".',
    ],
  },
  {
    file: "coverall-zap-tds.pdf",
    sheetCode: "ZAP",
    sheetTitle: "Zinc Chromate Alkyd Primer",
    priceListCode: null,
    status: "not-in-price-list",
    coverageSqmPerUnit: 25,
    coverageNote: "25–30 m² per gallon",
    notes: [
      'Not in the price list. May be the same as catalog item "AP 70 Zinc Chromate Primer" — confirm.',
    ],
  },
  {
    file: "coverall-zcp-tds.pdf",
    sheetCode: "ZCP",
    sheetTitle: "Zinc Chromate Primer (2-component epoxy)",
    priceListCode: null,
    status: "not-in-price-list",
    coverageSqmPerUnit: 24.8,
    coverageNote: "37.3 m²/gal at 50 microns; 24.8 m²/gal at 75 microns",
    notes: [
      "Not in the price list. Referenced by the RP100 sheet as the primer for GI substrates.",
    ],
  },
  {
    file: "coverall-znr-tds.pdf",
    sheetCode: "ZNR 200",
    sheetTitle: "Zinc Rich Epoxy Primer – Gray",
    priceListCode: null,
    status: "not-in-price-list",
    coverageSqmPerUnit: 24.8,
    coverageNote: "37.3 m²/gal at 50 microns; 24.8 m²/gal at 75 microns",
    notes: [
      'Not in the price list. Title says "ZNR", description says "ZNR 200" — confirm code.',
      'Title says Gray, but spec table lists "Yellow, Gray" (table appears copied from ZCP).',
    ],
  },
  // ── Added Nov 27, 2026: 20 more sheets found in the client's files ──────────
  {
    file: "coverall-101hb-tds.pdf",
    sheetCode: "101-HB",
    sheetTitle: "Epoxy Bonding Agent",
    priceListCode: "C-101HB",
    parts: 2,
    status: "match",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: [],
  },
  {
    file: "coverall-200lv-tds.pdf",
    sheetCode: "200LV",
    sheetTitle: "Epoxy Injection",
    priceListCode: "C-120LV",
    parts: 2,
    status: "conflict",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: [
      'Sheet code is 200LV; the price list sells "Epoxy Injection" as C-120LV. Confirm which code is current.',
    ],
  },
  {
    file: "coverall-2020ep-tds.pdf",
    sheetCode: "2020EP",
    sheetTitle: "Coaltar Epoxy",
    priceListCode: "C-2020",
    parts: 2,
    status: "match",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: ['Price list / catalog code is C-2020; sheet adds the "EP" suffix.'],
  },
  {
    file: "coverall-220e-tds.pdf",
    sheetCode: "220E",
    sheetTitle: "Epoxy Enamel",
    priceListCode: "C-383",
    parts: 2,
    status: "conflict",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: [
      'Sheet code is 220E; the old website listed "Epoxy Enamel" as 383 and the 2026 profile as 202E. Confirm the current code.',
    ],
  },
  {
    file: "coverall-225hb-tds.pdf",
    sheetCode: "225HB",
    sheetTitle: "Epoxy Putty",
    priceListCode: null,
    parts: 2,
    status: "not-in-price-list",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: ["Not in the price list \u2014 added to the catalog as Request a Quote."],
  },
  {
    file: "coverall-373f-tds.pdf",
    sheetCode: "373F",
    sheetTitle: "Polyamide Cured Epoxy Floor Coating",
    priceListCode: "C-373",
    parts: 2,
    status: "match",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: ['Price list code is C-373; sheet adds the "F" suffix.'],
  },
  {
    file: "coverall-404hb-tds.pdf",
    sheetCode: "404HB",
    sheetTitle: "High-Build Self-Priming Epoxy Mastic",
    priceListCode: "C-404HB",
    parts: 2,
    status: "match",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: [],
  },
  {
    file: "coverall-808me-tds.pdf",
    sheetCode: "808ME",
    sheetTitle: "Marine Epoxy Coating",
    priceListCode: null,
    parts: 2,
    status: "not-in-price-list",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: ["Not in the price list \u2014 added to the catalog as Request a Quote."],
  },
  {
    file: "coverall-c20-tds.pdf",
    sheetCode: "C20",
    sheetTitle: "Elastomeric Waterproofing Membrane",
    priceListCode: "C-C20",
    parts: 1,
    status: "match",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: [],
  },
  {
    file: "coverall-c40-tds.pdf",
    sheetCode: "C40",
    sheetTitle: "Cementitious Waterproofing",
    priceListCode: "C-C40",
    productCodes: ["C-C40", "C-C40R", "C-C40HB", "C-C40FC"],
    parts: 1,
    status: "match",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: [
      "Covers the whole C40 line (Pure, Rigid, High-Build, Flexible) — confirmed by the client.",
    ],
  },
  {
    file: "coverall-crb-10hb-tds.pdf",
    sheetCode: "CRB 10HB",
    sheetTitle: "Chlorinated Rubber-Based Coating",
    priceListCode: "C-CR10",
    parts: 1,
    status: "conflict",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: [
      'Linked to the catalog-only "CRB Intermediate Coat" (C-CR10). Confirm the product and code.',
    ],
  },
  {
    file: "coverall-crb-tp-tds.pdf",
    sheetCode: "CRB TP",
    sheetTitle: "Chlorinated Rubber-Based Traffic Paint",
    priceListCode: null,
    parts: 1,
    status: "not-in-price-list",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: ["Not in the price list \u2014 added to the catalog as Request a Quote."],
  },
  {
    file: "coverall-crc-tds.pdf",
    sheetCode: "CRC",
    sheetTitle: "Solventless Chemical Protective Coating",
    priceListCode: "C-CRC",
    parts: 2,
    status: "match",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: ['Price list calls it "Chemical Resistant Coating".'],
  },
  {
    file: "coverall-dps101-tds.pdf",
    sheetCode: "DPS101",
    sheetTitle: "Deep Penetrating Sealer",
    priceListCode: "C-DPS101",
    parts: 2,
    status: "match",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: [],
  },
  {
    file: "coverall-ep46-tds.pdf",
    sheetCode: "EP46",
    sheetTitle: "Anti-Corrosion Epoxy Primer",
    priceListCode: "C-EP46",
    parts: 2,
    status: "match",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: [],
  },
  {
    file: "coverall-etm-tds.pdf",
    sheetCode: "ETM",
    sheetTitle: "Epoxy Traffic Marking",
    priceListCode: null,
    parts: 2,
    status: "not-in-price-list",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: ["Not in the price list \u2014 added to the catalog as Request a Quote."],
  },
  {
    file: "coverall-frc-tds.pdf",
    sheetCode: "FRC",
    sheetTitle: "Fire Retardant Coating",
    priceListCode: null,
    parts: 1,
    status: "not-in-price-list",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: [
      "Not in the price list \u2014 added to the catalog as Request a Quote. Do not claim a fire rating until the client confirms certification.",
    ],
  },
  {
    file: "coverall-htc-tds.pdf",
    sheetCode: "HTC",
    sheetTitle: "High Temperature Coating",
    priceListCode: "C-HTC 600F",
    productCodes: ["C-HTC 600F", "C-HTC 800F", "C-HTC 1000F", "C-HTC 1200F", "C-HTC 1500F"],
    parts: 1,
    status: "match",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: ["One sheet covers all five temperature ratings."],
  },
  {
    file: "coverall-if-tds.pdf",
    sheetCode: "IF",
    sheetTitle: "Industrial Enamel Coat",
    priceListCode: "C-808IE",
    parts: 1,
    status: "conflict",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: [
      'Linked to the catalog-only "Industrial Enamel" (C-808IE, from the old website). Confirm the current code.',
    ],
  },
  {
    file: "coverall-lx01-03-tds.pdf",
    sheetCode: "LX01-03",
    sheetTitle: "Latex Paint",
    priceListCode: "C-LX01",
    productCodes: ["C-LX01", "C-LX02", "C-LX03"],
    parts: 1,
    status: "match",
    // TODO: read the coverage rate from the sheet (calculator stays hidden until set)
    coverageSqmPerUnit: null,
    notes: ["One sheet covers Flat, Semi-Gloss and Gloss Latex."],
  },
];
