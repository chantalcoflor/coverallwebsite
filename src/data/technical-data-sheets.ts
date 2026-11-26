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
];
