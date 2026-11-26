import { Phone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { site } from "@/config/site";

const nav = [
  { href: "/shop", label: "Products" },
  { href: "/services", label: "Services" },
  { href: "/projects", label: "Projects" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-sand-200/80 bg-ivory/85 backdrop-blur-md supports-[backdrop-filter]:bg-ivory/70">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-6 px-4 sm:h-[5.5rem] sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0" aria-label={`${site.brandName} home`}>
          <Image
            src="/brand/logo-horizontal.png"
            alt={site.legalName}
            width={860}
            height={200}
            priority
            className="h-11 w-auto sm:h-14"
          />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-4 py-2 text-sm font-medium text-ink-700 transition-colors hover:bg-sand-100 hover:text-ink-950"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <a
            href={`tel:${site.contact.telephone.e164}`}
            className="hidden items-center gap-2 text-sm font-semibold text-ink-900 xl:flex"
          >
            <Phone className="size-4 text-orange-700" aria-hidden />
            {site.contact.telephone.display}
          </a>
          <Link
            href="/book-inspection"
            className="inline-flex h-10 items-center rounded-full bg-ink-900 px-5 text-sm font-semibold text-white shadow-soft transition-colors hover:bg-ink-800"
          >
            <span className="sm:hidden">Free Inspection</span>
            <span className="hidden sm:inline">Book Free Inspection</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
