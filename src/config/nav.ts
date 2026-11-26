/** Site navigation — header, mobile menu and footer read from here. */
export const mainNav = [
  { href: "/shop", label: "Products" },
  { href: "/paint-systems", label: "Paint Systems" },
  { href: "/services", label: "Services" },
  { href: "/projects", label: "Projects" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

export const secondaryNav = [
  { href: "/technical-data-sheets", label: "Technical Data Sheets" },
  { href: "/request-quote", label: "Request a Quote" },
  { href: "/dealers", label: "Become a Dealer" },
  { href: "/faq", label: "FAQ" },
] as const;

export const legalNav = [
  { href: "/legal/privacy", label: "Privacy Policy" },
  { href: "/legal/terms", label: "Terms of Sale" },
  { href: "/legal/delivery-returns", label: "Delivery & Returns" },
] as const;
