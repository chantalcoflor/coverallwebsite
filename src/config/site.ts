/**
 * Company details — single source of truth for header, footer, legal pages,
 * emails, PDF letterhead and JSON-LD. Edit here, not in components.
 */
export const site = {
  legalName: "Coverall Preventive Products and Maintenance Inc.",
  shortName: "CPPMI",
  brandName: "Coverall",
  tagline: "We'll cover everything for you!",
  heroLine: "For your industrial paint needs!",
  description:
    "Coverall Preventive Products and Maintenance Inc. (CPPMI) manufactures industrial paints and protective coatings and provides waterproofing and coating application services from Naic, Cavite.",
  foundedOn: "2002-02-14",
  foundedYear: 2002,
  employees: 100,
  clientAccounts: 200,
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",

  address: {
    line1: "CPPMI Bldg 1, Coverall Compound",
    barangay: "Brgy. Calubcob",
    city: "Naic",
    province: "Cavite",
    postalCode: "4100",
    country: "Philippines",
    countryCode: "PH",
    /** One-line form for footers and PDFs */
    full: "CPPMI Bldg 1, Coverall Compound, Brgy. Calubcob, Naic, Cavite, Philippines 4100",
  },
  contact: {
    telephone: { display: "(02) 8664-8860", e164: "+63286648860" },
    /** All landlines, primary first. (02) 8475-4440 is from the TDS letterhead. */
    telephones: [
      { display: "(02) 8664-8860", e164: "+63286648860" },
      { display: "(02) 8475-4440", e164: "+63284754440" },
    ],
    /** All mobiles take calls, texts and WhatsApp. */
    mobiles: [
      { display: "+63 917 362 4701", e164: "+639173624701" },
      { display: "+63 916 679 4418", e164: "+639166794418" },
      { display: "+63 927 028 1522", e164: "+639270281522" },
    ],
    email: "coverall.incorporated@gmail.com",
  },
  social: {
    facebook: "https://www.facebook.com/coverall.incorporated",
    instagram: "https://www.instagram.com/coverall.incorporated",
    messenger: process.env.NEXT_PUBLIC_MESSENGER_URL ?? "https://m.me/coverall.incorporated",
    viber: process.env.NEXT_PUBLIC_VIBER_NUMBER ?? "+639173624701",
  },
  /** Office / plant hours (confirmed by the client, Nov 2026) */
  hours: {
    display: "Monday to Saturday, 7:00 AM – 4:00 PM",
    /** schema.org openingHours */
    schema: "Mo-Sa 07:00-16:00",
  },
  /** Google Maps embed query for the Contact page */
  mapQuery: "Calubcob, Naic, Cavite, Philippines",

  locale: "en-PH",
  currency: "PHP",
  timeZone: "Asia/Manila",

  services: [
    "Free site inspection",
    "Free project quotation",
    "Protective & industrial coatings",
    "Marine paints",
    "Floor coatings & toppings",
    "Grouts",
    "Waterproofing",
    "Industrial chemicals",
  ],
} as const;

export type Site = typeof site;
