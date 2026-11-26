/**
 * Content transcribed from "CPPMI Company Profile 2026" (client-supplied PDF).
 * Downloadable copy (compressed, 150 dpi): /docs/company/cppmi-company-profile-2026.pdf
 * Used by the About and Projects pages. Text kept verbatim except obvious typo fixes.
 */
export const companyProfile = {
  pdf: {
    href: "/docs/company/cppmi-company-profile-2026.pdf",
    title: "CPPMI Company Profile 2026",
    pages: 11,
  },

  about: [
    "Coverall Preventive Products and Maintenance Inc. is a corporation engaged in manufacturing and marketing of COVERALL paints, protective/industrial coatings, marine paints, floor coatings / toppings, grouts, waterproofing products, and other related industrial chemicals. CPPMI also renders services on paint and waterproofing applications for buildings (walls and floorings), tanks and steel structures.",
    "CPPMI is a family corporation founded on February 14, 2002. It is currently situated at Naic, Cavite, with approximately 100 employees. CPPMI prides itself on having innovative and industrious employees — presently securing over 200 accounts from various companies and organizations, taking pride in protective coatings and maintenance as its bread and butter.",
  ],

  mission: [
    "Be innovators that render world class products and services to consumers.",
    "Constantly evolve through continuous research and development on our products.",
    "Empower and inspire employees to aim for excellence and maintain a certain level of standards through trainings and incentives.",
  ],

  vision:
    "Our vision is for a trusted and highly credible services and manufacturing company that serves our clients with integrity in perfect partnership with quality products and workmanship.",

  services: {
    Waterproofing: [
      "Metal roof / metal roof gutter",
      "Concrete slab",
      "Repair of cracks on concrete wall",
      "Tank lining installation on cistern tank walls",
      "Steel gutter",
    ],
    "Anti-corrosion": ["Condenser pipes", "Goosenecks", "Ladders"],
  },

  /** Clients named in the profile's "Partial List of Completed Projects" (2021–2026). */
  clients: [
    "SM Prime Holdings Inc.",
    "Robinsons Land Corporation",
    "Monde M.Y. San Corporation",
    "Ginebra San Miguel Corporation",
    "XRC Mall Developer Inc.",
    "Vistamall",
    "Pearl Energy Philippines Operating Inc.",
    "Fast Logistics Corporation",
    "Fast Services Corporation",
    "Decathlon",
    "Anvaya Cove",
    "Aboitiz / Lima Land",
    "Starmall",
    "Westlake Medical Center",
    "Technopoint Ortigas",
    "The Podium Mall",
  ],
} as const;
