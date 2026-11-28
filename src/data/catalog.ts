/**
 * CPPMI catalog — source data for prisma/seed.ts.
 *
 * Sources:
 *   - Updated price list (as of September 1, 2026)            → prices, units, swatches
 *   - Named factory colors list (client brief §6)               → Custom Color dropdown
 *   - Technical Data Sheets (src/data/technical-data-sheets.ts) → TDS links, coverage rates
 *   - WordPress site + 2026 company profile                     → catalog-only product names
 *
 * Prices are in PESOS here for readability; the seed converts them to centavos.
 * A [low, high] range follows the range rule: White & Black = low, Custom Color = high.
 * `colorPrices` (price list "per color", Nov 2026) overrides that per color: "White" and
 * "Black" set those variants; a named color gets its own price; any other custom color
 * (picked on the color wheel / typed code) pays the high end.
 * `price: null` → "Request a Quote".
 *
 * TODO: client to confirm — ALL product descriptions below are draft copy written from
 * product names and data-sheet titles only. No technical specs or certifications are claimed.
 */

export type CategorySlug =
  | "latex"
  | "waterproofing"
  | "epoxy-primers"
  | "topcoats"
  | "high-temperature"
  | "grouts-bonding"
  | "primers-enamels"
  | "chlorinated-rubber"
  | "marine"
  | "solvents-others";

export interface CatalogCategory {
  slug: CategorySlug;
  name: string;
  description: string;
}

export const categories: CatalogCategory[] = [
  {
    slug: "latex",
    name: "Latex Paints",
    description: "Water-based acrylic paints for interior and exterior walls and roofs.",
  },
  {
    slug: "waterproofing",
    name: "Waterproofing",
    description: "Liquid membranes, cementitious coatings and sealants for roofs, slabs and walls.",
  },
  {
    slug: "epoxy-primers",
    name: "Epoxy Primers & Sealers",
    description: "Primers, sealers and mastics that prepare concrete and steel for topcoats.",
  },
  {
    slug: "topcoats",
    name: "Topcoats & Floor Coatings",
    description: "Epoxy, polyurethane and specialty topcoats for floors, tanks and structures.",
  },
  {
    slug: "high-temperature",
    name: "High-Temperature Coatings",
    description: "Heat-resistant coatings rated by operating temperature.",
  },
  {
    slug: "grouts-bonding",
    name: "Grouts, Bonding & Repair",
    description: "Epoxy grouts, bonding agents, injection resins, skim coats and tile products.",
  },
  {
    slug: "primers-enamels",
    name: "Primers & Enamels",
    description: "Alkyd and zinc primers, enamels and direct-to-metal coatings.",
  },
  {
    slug: "chlorinated-rubber",
    name: "Chlorinated Rubber System",
    description: "Chlorinated rubber-based primer, intermediate coat and topcoat.",
  },
  {
    slug: "marine",
    name: "Marine Coatings",
    description: "Coatings for marine and wet-service environments.",
  },
  {
    slug: "solvents-others",
    name: "Solvents & Others",
    description: "Thinners, reducers, accelerators and related materials.",
  },
];

/**
 * Approximate display colors for the preview tint and dropdown chips.
 * These are NOT color-matched to factory batches — editable per product in admin.
 * TODO: client to confirm hex values against physical color cards.
 */
export const colorHex: Record<string, string> = {
  "Apple Green": "#8DB600",
  "Avocado Green": "#6B8E23",
  "Azure Blue": "#3A8DDE",
  "Baguio Green": "#3B7A3A",
  Beige: "#D9C7A3",
  "Beige (low visco)": "#D9C7A3",
  Blue: "#1F5FAD",
  "Blue Gray": "#6A7F92",
  "Blue Green": "#0D8B8B",
  Brown: "#6D4C2F",
  Caramel: "#AF6E3D",
  Cream: "#F2E6C9",
  "Chocolate Brown": "#5A3A22",
  Clear: "#F4F4F0",
  "Cream Surprise": "#F3E3B5",
  "Dark Gray": "#555555",
  "Fortune Green": "#3E8E5E",
  Gray: "#8A8A8A",
  Green: "#2E7D32",
  "Green (Condenser)": "#3C6E47",
  "Green (Helipad)": "#2F7D4F",
  "Green HB": "#2F6B3A",
  Greenway: "#3F7F5F",
  "International Red": "#C1272D",
  Ivory: "#FFFFF0",
  "Lace Elbow": "#E9DCC4",
  "Lemon Yellow": "#FFF44F",
  "Light Brown": "#A47551",
  "Light Gray": "#C8C8C8",
  "Mint Green": "#98D8B0",
  "Off White": "#F5F3EA",
  Orange: "#F57C00",
  "Pearl White": "#F2EFE6",
  Pink: "#E8A0B4",
  Red: "#C62828",
  "Red Oxide": "#7B2E1E",
  Rosiana: "#E9B97A",
  "Rosiana Gloss": "#E9B97A",
  "Rosiana Matte": "#E9B97A",
  "Royal Blue": "#2346A0",
  "SM Blue": "#1B4F9C",
  Silver: "#C0C0C0",
  "Silver Gray": "#A8A9AD",
  "Spanish Red": "#B3352B",
  Suede: "#A8896B",
  "Super White": "#FFFFFF",
  "Traffic Blue": "#1E4D8C",
  "Traffic Yellow": "#F7B500",
  Violet: "#6A4C93",
  "White (low visco)": "#FAFAFA",
  Yellow: "#F6C700",
  "Yellow-Rosiana": "#F2C14E",
};

// Shared named-color lists (brief §6)
// Latex semi-gloss / gloss: price list (Nov 2026), main table
const LX_GLOSS_COLORS = ["Cream", "Brown", "Yellow", "Green", "Ivory", "Blue", "Rosiana", "Red"];
const LX_GLOSS_PRICES: Record<string, number> = {
  White: 800,
  Cream: 800,
  Brown: 800,
  Yellow: 850,
  Green: 1000,
  Ivory: 1000,
  Blue: 1000,
  Rosiana: 1000,
  Red: 1000,
};
const PU_202_COLORS = [
  "Apple Green",
  "Beige",
  "Blue Gray",
  "Brown",
  "Chocolate Brown",
  "Clear",
  "Fortune Green",
  "Gray",
  "Green",
  "Green (Condenser)",
  "Green (Helipad)",
  "International Red",
  "Lemon Yellow",
  "Off White",
  "Pink",
  "Rosiana Matte",
  "Rosiana Gloss",
  "Silver Gray",
  "Traffic Blue",
  "Yellow",
];
const HTC_COLORS = ["Blue", "Blue Green", "Green", "Silver"];

export interface CatalogProduct {
  /** Factory code; null for unbranded items (Accelerator, Silica Sand…) */
  code: string | null;
  name: string;
  category: CategorySlug;
  unit: string;
  /** Pesos. number = single price; [low, high] = range rule; null = Request a Quote */
  price: number | [number, number] | null;
  /**
   * 2 = two-component product sold as Part A (blue label) + Part B (red label);
   * omitted = single-part (green label). Drives the product photo.
   */
  parts?: 1 | 2;
  /** White / Black / Custom swatches (color required before Add to Basket) */
  swatches: boolean;
  /** Named factory colors offered under Custom Color */
  colors?: string[];
  /** Pesos per color (keys: "White", "Black" or a name in `colors`). See header. */
  colorPrices?: Record<string, number>;
  shortDescription: string;
  /** File name under /public/docs/tds/ */
  tds?: string;
  featured?: boolean;
  /** Open questions for the client, kept with the data */
  notes?: string[];
}

export const products: CatalogProduct[] = [
  // ── Latex ────────────────────────────────────────────────────────────────
  {
    code: "C-LX01",
    name: "Flat Latex",
    category: "latex",
    unit: "gal",
    price: [550, 980],
    swatches: true,
    colors: ["Green", "Orange", "Red"],
    colorPrices: { White: 550, Green: 550, Orange: 700, Red: 980 },
    shortDescription:
      "Water-based acrylic flat latex for interior and exterior concrete and masonry walls. Low-sheen finish.",
    featured: true,
    tds: "coverall-lx01-03-tds.pdf",
  },
  {
    code: "C-LX02",
    name: "Semi-Gloss Latex",
    category: "latex",
    unit: "gal",
    price: [800, 1000],
    swatches: true,
    colors: LX_GLOSS_COLORS,
    colorPrices: LX_GLOSS_PRICES,
    shortDescription:
      "Water-based acrylic semi-gloss latex for interior and exterior walls. Easier to wipe clean than flat finishes.",
    tds: "coverall-lx01-03-tds.pdf",
  },
  {
    code: "C-LX03",
    name: "Gloss Latex",
    category: "latex",
    unit: "gal",
    price: [800, 1000],
    swatches: true,
    colors: LX_GLOSS_COLORS,
    colorPrices: LX_GLOSS_PRICES,
    shortDescription:
      "Water-based acrylic gloss latex for interior and exterior walls where a glossy finish is wanted.",
    tds: "coverall-lx01-03-tds.pdf",
  },
  {
    code: "C-RP100",
    name: "Roofing Paint",
    category: "latex",
    unit: "gal",
    price: [750, 1100],
    swatches: true,
    colors: ["Spanish Red", "Green", "Off White", "Blue", "Cream Surprise", "Yellow", "Red"],
    colorPrices: {
      "Spanish Red": 750,
      Green: 750,
      "Off White": 750,
      Blue: 820,
      Black: 860,
      White: 900,
      "Cream Surprise": 900,
      Yellow: 950,
      Red: 1100,
    },
    shortDescription:
      "Acrylic roofing paint for metal and GI roofs. Apply over a suitable primer on galvanized iron.",
    tds: "coverall-rp100-tds.pdf",
    featured: true,
  },
  {
    code: "C-LX65",
    name: "Textured Coating",
    category: "latex",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription: "Textured coating for decorative wall finishes. Contact us for a quotation.",
  },

  // ── Waterproofing ────────────────────────────────────────────────────────
  {
    code: "C-C20",
    name: "Elastomeric Liquid Membrane",
    category: "waterproofing",
    unit: "gal",
    price: 820,
    swatches: true,
    colors: [
      "Blue",
      "Cream Surprise",
      "Dark Gray",
      "Gray",
      "Green",
      "Lace Elbow",
      "Lemon Yellow",
      "Light Gray",
      "Off White",
      "Red",
      "Yellow",
    ],
    shortDescription:
      "Elastomeric liquid-applied waterproofing membrane for roof decks, slabs, gutters and walls.",
    featured: true,
    tds: "coverall-c20-tds.pdf",
  },
  {
    code: "C-SK500",
    name: "Fiber Sealant",
    category: "waterproofing",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription:
      "Fiber-reinforced sealant for waterproofing details. Contact us for a quotation.",
  },
  {
    code: "C-C40",
    name: "Cementitious Pure",
    category: "waterproofing",
    unit: "gal",
    price: 900,
    swatches: false,
    shortDescription:
      "Cementitious waterproofing coating for concrete slabs, walls, basements and water tanks.",
    featured: true,
    tds: "coverall-c40-tds.pdf",
  },
  {
    code: "C-C40R",
    name: "Cementitious Rigid",
    category: "waterproofing",
    unit: "gal",
    price: 650,
    swatches: false,
    shortDescription:
      "Rigid cementitious waterproofing coating for stable concrete surfaces not subject to movement.",
    tds: "coverall-c40-tds.pdf",
  },
  {
    code: "C-C40HB",
    name: "Cementitious High-Build",
    category: "waterproofing",
    unit: "gal",
    price: 700,
    swatches: false,
    shortDescription:
      "High-build cementitious waterproofing coating for thicker application on concrete.",
    tds: "coverall-c40-tds.pdf",
  },
  {
    code: "C-C40FC",
    name: "Cementitious Flexible",
    category: "waterproofing",
    unit: "gal",
    price: 1220,
    swatches: false,
    shortDescription:
      "Flexible cementitious waterproofing coating for concrete surfaces that may move or develop hairline cracks.",
    tds: "coverall-c40-tds.pdf",
  },
  {
    code: "C-PU 202WM",
    name: "Polyurethane Liquid Membrane",
    category: "waterproofing",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription: "Polyurethane liquid waterproofing membrane. Contact us for a quotation.",
    tds: "coverall-pu-202wm-tds.pdf",
    notes: ["Not in the Sept 2026 price list — confirm it is separate from C-PU 202W/202M."],
  },

  // ── Epoxy primers & sealers ──────────────────────────────────────────────
  {
    code: "C-EP46",
    name: "Epoxy Primer",
    category: "epoxy-primers",
    unit: "gal",
    parts: 2, // TDS shows Part A + Part B cans
    price: 1450,
    swatches: true,
    colors: [
      "Avocado Green",
      "Beige",
      "Cream Surprise",
      "Gray",
      "Green",
      "Lace Elbow",
      "Red Oxide",
    ],
    shortDescription:
      "Epoxy anti-corrosive primer for steel and concrete, applied before epoxy or polyurethane topcoats.",
    featured: true,
    tds: "coverall-ep46-tds.pdf",
  },
  {
    code: "C-DPS101",
    name: "Deep Penetrating Sealer",
    category: "epoxy-primers",
    unit: "gal",
    price: 1400,
    swatches: false,
    shortDescription:
      "Clear penetrating sealer for concrete, used to seal and prepare the surface before coating.",
    tds: "coverall-dps101-tds.pdf",
    parts: 2, // TDS shows Part A + Part B cans
  },
  {
    code: "C-404HB",
    name: "Self-Priming Epoxy Mastic",
    category: "epoxy-primers",
    unit: "gal",
    parts: 2, // TDS shows Part A + Part B cans
    price: 1400,
    swatches: true,
    colors: ["Blue", "Gray", "Green HB", "Lemon Yellow", "Red Oxide"],
    shortDescription: "High-build, self-priming epoxy mastic for steel structures and equipment.",
    tds: "coverall-404hb-tds.pdf",
  },

  // ── Topcoats & floor coatings ────────────────────────────────────────────
  {
    code: "C-373",
    name: "Polyamide Epoxy Floor Coating",
    category: "topcoats",
    unit: "gal",
    parts: 2, // TDS shows Part A + Part B cans
    price: 1800,
    swatches: true,
    colors: ["Beige", "Green", "Greenway", "Lemon Yellow", "Light Gray"],
    shortDescription:
      "Polyamide-cured epoxy coating for concrete floors in warehouses, plants and parking areas.",
    featured: true,
    tds: "coverall-373f-tds.pdf",
  },
  {
    code: "C-CRC",
    name: "Chemical Resistant Coating",
    category: "topcoats",
    unit: "gal",
    price: 2200,
    swatches: true,
    colors: [
      "Apple Green",
      "Beige",
      "Blue",
      "Dark Gray",
      "Gray",
      "Lemon Yellow",
      "Red Oxide",
      "Violet",
    ],
    shortDescription:
      "Amine-cured epoxy coating for floors and surfaces exposed to chemical spills.",
    tds: "coverall-crc-tds.pdf",
    parts: 2, // TDS shows Part A + Part B cans
  },
  {
    code: "C-SLE",
    name: "Self-Levelling Epoxy Floor Coating",
    category: "topcoats",
    unit: "gal",
    parts: 2, // TDS shows Part A + Part B cans
    price: 2100,
    swatches: true,
    colors: ["Avocado Green", "Beige", "Brown", "Fortune Green", "Yellow"],
    shortDescription: "Self-levelling epoxy for a smooth, seamless finish on concrete floors.",
    tds: "coverall-sle-tds.pdf",
  },
  {
    code: "C-TLE FG",
    name: "Tank Lining Epoxy",
    category: "topcoats",
    unit: "gal",
    price: 2500,
    swatches: true,
    colors: ["Beige (low visco)", "Light Brown", "Light Gray", "Off White", "White (low visco)"],
    shortDescription: "Epoxy lining for the interior of water tanks and cisterns.",
    tds: "coverall-tle-fg-tds.pdf",
    notes: ["TDS says white only; price list offers colors — using the price list."],
  },
  {
    code: "C-T150",
    name: "Thermoblock (heat-insulating)",
    category: "topcoats",
    unit: "gal",
    price: 950,
    swatches: true,
    colors: ["Blue", "Light Gray", "Spanish Red", "Super White"],
    shortDescription:
      "Heat-insulating coating for roofs and walls to help reduce heat transfer from the sun.",
    tds: "coverall-t150-tds.pdf",
    featured: true,
    notes: ["TDS says white only; price list offers colors — using the price list."],
  },
  {
    code: "C-PU 202F",
    name: "Polyurethane Topcoat",
    category: "topcoats",
    unit: "gal",
    parts: 2, // TDS shows Part A + Part B cans
    price: 2200, // Nov 2026 price list: flat ₱2,200 for every color
    swatches: true,
    colors: PU_202_COLORS,
    shortDescription:
      "Aliphatic polyurethane topcoat for steel and concrete, applied over a compatible epoxy primer.",
    tds: "coverall-pu-202f-tds.pdf",
    featured: true,
  },
  {
    code: "C-PU 202M",
    name: "Polyurethane Topcoat Matte",
    category: "topcoats",
    unit: "gal",
    parts: 2, // inferred (epoxy/PU) — TODO: client to confirm
    price: 2250,
    swatches: true,
    colors: PU_202_COLORS,
    shortDescription: "Polyurethane topcoat with a matte finish.",
  },
  {
    code: "C-PU 202W",
    name: "Polyurethane Topcoat Waterbased",
    category: "topcoats",
    unit: "gal",
    parts: 2, // inferred (epoxy/PU) — TODO: client to confirm
    price: 1600,
    swatches: true,
    colors: PU_202_COLORS,
    shortDescription: "Water-based polyurethane topcoat.",
  },
  {
    code: "C-CRB",
    name: "Chlorinated Rubber-Based Topcoat",
    category: "topcoats",
    unit: "gal",
    price: 1600,
    swatches: true,
    colors: ["Green", "Royal Blue", "Traffic Yellow", "Yellow"],
    shortDescription:
      "Chlorinated rubber-based topcoat, commonly used for road and traffic markings and pools.",
  },
  {
    code: "C-383",
    name: "Epoxy Enamel",
    category: "topcoats",
    unit: "gal",
    parts: 2, // TDS shows Part A + Part B cans
    price: null,
    swatches: false,
    shortDescription: "Epoxy enamel topcoat. Contact us for a quotation.",
    notes: ['2026 profile lists "202E Epoxy Enamel" in this slot — confirm code.'],
    tds: "coverall-220e-tds.pdf",
  },
  {
    code: "C-425HS",
    name: "High-Solids Amine-Cured Epoxy Topcoat",
    category: "topcoats",
    unit: "gal",
    parts: 2, // inferred (epoxy/PU) — TODO: client to confirm
    price: null,
    swatches: false,
    shortDescription: "High-solids, amine-cured epoxy topcoat. Contact us for a quotation.",
  },
  {
    code: "C-200AC",
    name: "Epoxy Anti-Corrosive Paint",
    category: "topcoats",
    unit: "gal",
    parts: 2, // inferred (epoxy/PU) — TODO: client to confirm
    price: null,
    swatches: false,
    shortDescription: "Epoxy anti-corrosive paint for steel. Contact us for a quotation.",
  },
  {
    code: "C-222AS",
    name: "Anti-Static Epoxy Topcoat",
    category: "topcoats",
    unit: "gal",
    parts: 2, // inferred (epoxy/PU) — TODO: client to confirm
    price: null,
    swatches: false,
    shortDescription:
      "Anti-static epoxy topcoat for floors in electronics and controlled areas. Contact us for a quotation.",
  },
  {
    code: "C-ETM",
    name: "Epoxy Traffic Marking",
    category: "topcoats",
    unit: "gal",
    price: null,
    swatches: false,
    // TODO: client to confirm — draft copy from the TDS title only
    shortDescription: "Two-component epoxy for durable floor and traffic markings.",
    tds: "coverall-etm-tds.pdf",
    parts: 2, // TDS shows Part A + Part B cans
  },
  {
    code: "C-FRC",
    name: "Fire Retardant Coating",
    category: "topcoats",
    unit: "gal",
    price: null,
    swatches: false,
    // TODO: client to confirm — draft copy from the TDS title only
    shortDescription:
      "Fire retardant coating. Ask our team for specifications and suitable substrates.",
    tds: "coverall-frc-tds.pdf",
  },

  // ── High-temperature ─────────────────────────────────────────────────────
  {
    code: "C-HTC 600F",
    name: "Heat Resistant Coating (400°F–600°F)",
    category: "high-temperature",
    unit: "gal",
    price: 4000,
    swatches: true,
    colors: HTC_COLORS,
    shortDescription:
      "Heat-resistant coating for surfaces operating at 400°F–600°F such as pipes, stacks and mufflers.",
    tds: "coverall-htc-tds.pdf",
  },
  {
    code: "C-HTC 800F",
    name: "Heat Resistant Coating (600°F–800°F)",
    category: "high-temperature",
    unit: "gal",
    price: 5000,
    swatches: true,
    colors: HTC_COLORS,
    shortDescription: "Heat-resistant coating for surfaces operating at 600°F–800°F.",
    tds: "coverall-htc-tds.pdf",
  },
  {
    code: "C-HTC 1000F",
    name: "Heat Resistant Coating (800°F–1000°F)",
    category: "high-temperature",
    unit: "gal",
    price: 6000,
    swatches: true,
    colors: HTC_COLORS,
    shortDescription: "Heat-resistant coating for surfaces operating at 800°F–1000°F.",
    tds: "coverall-htc-tds.pdf",
  },
  {
    code: "C-HTC 1200F",
    name: "Heat Resistant Coating (1000°F–1200°F)",
    category: "high-temperature",
    unit: "gal",
    price: 7000,
    swatches: true,
    colors: HTC_COLORS,
    shortDescription: "Heat-resistant coating for surfaces operating at 1000°F–1200°F.",
    tds: "coverall-htc-tds.pdf",
  },
  {
    code: "C-HTC 1500F",
    name: "Heat Resistant Coating (1200°F–1500°F)",
    category: "high-temperature",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription:
      "Heat-resistant coating for surfaces operating at 1200°F–1500°F. Contact us for a quotation.",
    tds: "coverall-htc-tds.pdf",
  },

  // ── Grouts, bonding & repair ─────────────────────────────────────────────
  {
    code: "C-100G",
    name: "Epoxy Grout",
    category: "grouts-bonding",
    unit: "bag (20 kg)",
    price: 2000,
    swatches: false,
    shortDescription: "Epoxy grout for machine bases, anchor bolts and structural gaps.",
  },
  {
    code: "C-101HB",
    name: "Epoxy Bonding Agent",
    category: "grouts-bonding",
    unit: "gal",
    parts: 2, // TDS shows Part A + Part B cans
    price: 2000,
    swatches: false,
    shortDescription:
      "Epoxy bonding agent for joining new concrete or mortar to existing concrete.",
    tds: "coverall-101hb-tds.pdf",
  },
  {
    code: "C-120LV",
    name: "Epoxy Injection",
    category: "grouts-bonding",
    unit: "gal",
    parts: 2, // TDS shows Part A + Part B cans
    price: 1600,
    swatches: false,
    shortDescription: "Low-viscosity epoxy for injecting and sealing cracks in concrete.",
    tds: "coverall-200lv-tds.pdf",
  },
  {
    code: "C-150HB",
    name: "Epoxy Floor Topping",
    category: "grouts-bonding",
    unit: "gal",
    parts: 2, // inferred (epoxy/PU) — TODO: client to confirm
    price: null,
    swatches: false,
    shortDescription: "Epoxy floor topping for heavy-duty floors. Contact us for a quotation.",
  },
  {
    code: "C-225HB",
    name: "Epoxy Putty",
    category: "grouts-bonding",
    unit: "gal",
    price: null,
    swatches: false,
    // TODO: client to confirm — draft copy from the TDS title only
    shortDescription:
      "Two-component epoxy putty for patching and filling concrete and metal surfaces.",
    tds: "coverall-225hb-tds.pdf",
    parts: 2, // TDS shows Part A + Part B cans
  },
  {
    code: "C-RS",
    name: "Rubber Sealant",
    category: "grouts-bonding",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription: "Rubber sealant for joints and details. Contact us for a quotation.",
  },
  {
    code: "C-SK300",
    name: "Skim Coat – White",
    category: "grouts-bonding",
    unit: "bag (20 kg)",
    price: 350,
    swatches: false,
    shortDescription: "White skim coat for smoothing concrete and masonry walls before painting.",
  },
  {
    code: "C-SK301",
    name: "Skim Coat – Gray",
    category: "grouts-bonding",
    unit: "bag (20 kg)",
    price: 300,
    swatches: false,
    shortDescription: "Gray skim coat for smoothing concrete and masonry walls before painting.",
  },
  {
    code: "C-TG205",
    name: "Tile Grout – Gray",
    category: "grouts-bonding",
    unit: "bag (20 kg)",
    price: 350,
    swatches: false,
    shortDescription: "Gray tile grout for filling joints between floor and wall tiles.",
  },
  {
    code: "C-TG206",
    name: "Tile Grout – White",
    category: "grouts-bonding",
    unit: "bag (20 kg)",
    price: 450,
    swatches: false,
    shortDescription: "White tile grout for filling joints between floor and wall tiles.",
  },
  {
    code: "C-TC200",
    name: "Tile Adhesive – Gray",
    category: "grouts-bonding",
    unit: "bag (20 kg)",
    price: 500,
    swatches: false,
    shortDescription: "Cement-based tile adhesive for setting floor and wall tiles.",
  },

  // ── Primers & enamels ────────────────────────────────────────────────────
  {
    code: "C-AP50",
    name: "Red Oxide Primer",
    category: "primers-enamels",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription: "Red oxide primer for steel. Contact us for a quotation.",
  },
  {
    code: "C-AP70",
    name: "Zinc Chromate Primer",
    category: "primers-enamels",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription: "Zinc chromate primer for steel. Contact us for a quotation.",
    notes: ["Confirm whether AP 70 and ZAP are the same product."],
  },
  {
    code: "C-AP60",
    name: "Red Lead Primer",
    category: "primers-enamels",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription: "Red lead primer for steel. Contact us for a quotation.",
  },
  {
    code: "C-ZAP",
    name: "Zinc Chromate Alkyd Primer",
    category: "primers-enamels",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription: "Alkyd-based zinc chromate primer for steel. Contact us for a quotation.",
    tds: "coverall-zap-tds.pdf",
    notes: ["Not in the Sept 2026 price list. Confirm whether AP 70 and ZAP are the same product."],
  },
  {
    code: "C-ZCP",
    name: "Zinc Chromate Primer (Epoxy)",
    category: "primers-enamels",
    unit: "gal",
    parts: 2, // TDS shows Part A + Part B cans
    price: null,
    swatches: false,
    shortDescription:
      "Two-component epoxy zinc chromate primer, including for galvanized iron. Contact us for a quotation.",
    tds: "coverall-zcp-tds.pdf",
    notes: ["Not in the Sept 2026 price list."],
  },
  {
    code: "C-ZNR 200",
    name: "Zinc Rich Epoxy Primer – Gray",
    category: "primers-enamels",
    unit: "gal",
    parts: 2, // TDS shows Part A + Part B cans
    price: null,
    swatches: false,
    shortDescription: "Zinc-rich epoxy primer for steel. Contact us for a quotation.",
    tds: "coverall-znr-tds.pdf",
    notes: ['Not in the Sept 2026 price list. Code is "ZNR" on the title, "ZNR 200" in the text.'],
  },
  {
    code: "C-WPS",
    name: "Acrylic Masonry Primer and Sealer",
    category: "primers-enamels",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription:
      "Acrylic primer and sealer for concrete and masonry before painting. Contact us for a quotation.",
    tds: "coverall-wps-tds.pdf",
    notes: ["Not in the Sept 2026 price list."],
  },
  {
    code: "C-800",
    name: "Quick-Drying Enamel",
    category: "primers-enamels",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription: "Quick-drying enamel for metal and wood. Contact us for a quotation.",
  },
  {
    code: "C-808IE",
    name: "Industrial Enamel",
    category: "primers-enamels",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription:
      "Industrial enamel for steel structures and equipment. Contact us for a quotation.",
    tds: "coverall-if-tds.pdf",
  },
  {
    code: "C-DTM55",
    name: "Direct-to-Metal Coating",
    category: "primers-enamels",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription:
      "Coating designed to be applied directly to metal surfaces. Contact us for a quotation.",
  },
  {
    code: "C-45AL",
    name: "Alkyd Aluminum Topcoat",
    category: "primers-enamels",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription: "Alkyd aluminum topcoat for metal surfaces. Contact us for a quotation.",
  },

  // ── Chlorinated rubber system ────────────────────────────────────────────
  {
    code: "C-CR11",
    name: "CRB Primer",
    category: "chlorinated-rubber",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription: "Chlorinated rubber-based primer. Contact us for a quotation.",
  },
  {
    code: "C-CR10",
    name: "CRB Intermediate Coat",
    category: "chlorinated-rubber",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription: "Chlorinated rubber-based intermediate coat. Contact us for a quotation.",
    tds: "coverall-crb-10hb-tds.pdf",
  },
  {
    code: "C-CR20",
    name: "CRB Topcoat",
    category: "chlorinated-rubber",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription: "Chlorinated rubber-based topcoat. Contact us for a quotation.",
  },
  {
    code: "C-CRB TP",
    name: "Chlorinated Rubber-Based Traffic Paint",
    category: "chlorinated-rubber",
    unit: "gal",
    price: null,
    swatches: false,
    // TODO: client to confirm — draft copy from the TDS title only
    shortDescription: "Chlorinated rubber-based traffic paint for road and parking-area markings.",
    tds: "coverall-crb-tp-tds.pdf",
  },

  // ── Marine ───────────────────────────────────────────────────────────────
  {
    code: "C-SEALKOTE 911",
    name: "Sealkote All Weather Waterproofing Sealant",
    category: "marine",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription: "All-weather waterproofing sealant. Contact us for a quotation.",
    tds: "coverall-sealkote-911-tds.pdf",
  },
  {
    code: "C-2020",
    name: "Coal Tar Epoxy",
    category: "marine",
    unit: "gal",
    parts: 2, // TDS shows Part A + Part B cans
    price: null,
    swatches: false,
    shortDescription:
      "Coal tar epoxy for submerged and buried steel and concrete. Contact us for a quotation.",
    tds: "coverall-2020ep-tds.pdf",
  },
  {
    code: "C-1770",
    name: "Epoxy Anti-Fouling",
    category: "marine",
    unit: "gal",
    parts: 2, // inferred (epoxy/PU) — TODO: client to confirm
    price: null,
    swatches: false,
    shortDescription: "Epoxy anti-fouling coating for marine use. Contact us for a quotation.",
  },
  {
    code: "C-808ME",
    name: "Marine Epoxy Coating",
    category: "marine",
    unit: "gal",
    price: null,
    swatches: false,
    // TODO: client to confirm — draft copy from the TDS title only
    shortDescription: "Two-component epoxy coating for marine and immersion service.",
    tds: "coverall-808me-tds.pdf",
    parts: 2, // TDS shows Part A + Part B cans
  },

  // ── Solvents & others ────────────────────────────────────────────────────
  {
    code: "C-TR100",
    name: "Xylene – Clear",
    category: "solvents-others",
    unit: "gal",
    price: 900,
    swatches: false,
    shortDescription: "Xylene solvent for thinning and equipment clean-up.",
  },
  {
    code: "C-TR115",
    name: "Epoxy Reducer",
    category: "solvents-others",
    unit: "gal",
    price: null,
    swatches: false,
    shortDescription: "Reducer for thinning epoxy coatings. Contact us for a quotation.",
    tds: "coverall-tr115-tds.pdf",
    notes: ["Not in the Sept 2026 price list."],
  },
  {
    code: null,
    name: "Accelerator",
    category: "solvents-others",
    unit: "liter",
    price: 900,
    swatches: false,
    shortDescription: "Accelerator additive. Ask our team which products it is used with.",
  },
  {
    code: null,
    name: "Alcohol",
    category: "solvents-others",
    unit: "liter",
    price: null,
    swatches: false,
    shortDescription: "Alcohol for industrial use. Contact us for a quotation.",
  },
  {
    code: null,
    name: "Silica Sand",
    category: "solvents-others",
    unit: "bag",
    price: 600,
    swatches: false,
    shortDescription: "Silica sand for epoxy mortars, toppings and anti-skid finishes.",
  },
  {
    code: null,
    name: "Calciumine",
    category: "solvents-others",
    unit: "kg",
    price: 6,
    swatches: false,
    shortDescription: "Calciumine powder, sold by the kilogram.",
  },
];

/**
 * Paint-system recommender rules (surface → products). Seeded defaults only;
 * editable in admin. TODO: client to confirm each system.
 * Based on the systems used in CPPMI project submittals (DPS101 → C40 → C20 → PU 202F)
 * and the RP100 data sheet (ZCP primer on GI).
 */
export interface CatalogPaintSystem {
  surface: string;
  title: string;
  description: string;
  steps: {
    code: string;
    role: "SEALER" | "PRIMER" | "INTERMEDIATE" | "TOPCOAT" | "WATERPROOFING";
    coats?: number;
    note?: string;
  }[];
}

export const paintSystems: CatalogPaintSystem[] = [
  {
    surface: "concrete-roof",
    title: "Concrete roof deck waterproofing",
    description: "Exposed concrete roof decks and slabs.",
    steps: [
      { code: "C-DPS101", role: "SEALER", coats: 1 },
      { code: "C-C40", role: "WATERPROOFING", coats: 2 },
      { code: "C-C20", role: "WATERPROOFING", coats: 2 },
      { code: "C-PU 202F", role: "TOPCOAT", coats: 2 },
    ],
  },
  {
    surface: "metal-roof",
    title: "Metal / GI roof",
    description: "Galvanized iron and metal roofing.",
    steps: [
      { code: "C-ZCP", role: "PRIMER", coats: 1 },
      { code: "C-RP100", role: "TOPCOAT", coats: 2 },
    ],
  },
  {
    surface: "steel-structure",
    title: "Steel structures",
    description: "Structural steel, pipes, railings and equipment.",
    steps: [
      { code: "C-EP46", role: "PRIMER", coats: 1 },
      { code: "C-404HB", role: "INTERMEDIATE", coats: 1 },
      { code: "C-PU 202F", role: "TOPCOAT", coats: 2 },
    ],
  },
  {
    surface: "floor",
    title: "Concrete floors",
    description: "Warehouse, plant and parking floors.",
    steps: [
      { code: "C-DPS101", role: "SEALER", coats: 1 },
      { code: "C-373", role: "TOPCOAT", coats: 2, note: "Or C-SLE for a self-levelling finish." },
    ],
  },
  {
    surface: "water-tank",
    title: "Water tanks & cisterns",
    description: "Interior lining of concrete or steel water tanks.",
    steps: [{ code: "C-TLE FG", role: "TOPCOAT", coats: 2 }],
  },
  {
    surface: "high-temp",
    title: "High-temperature surfaces",
    description: "Exhaust pipes, stacks, mufflers and ovens.",
    steps: [
      {
        code: "C-HTC 600F",
        role: "TOPCOAT",
        coats: 2,
        note: "Choose the C-HTC rating that matches the operating temperature.",
      },
    ],
  },
];
