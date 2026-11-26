import { Phone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { CartButton } from "@/components/cart/cart-button";
import { site } from "@/config/site";

import { MobileNav } from "./mobile-nav";
import { NavLinks } from "./nav-links";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-sand-200/80 bg-ivory/85 backdrop-blur-md supports-[backdrop-filter]:bg-ivory/70">
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-4 px-4 sm:h-[5.5rem] sm:px-6 lg:px-8">
        <div className="flex items-center gap-1">
          <MobileNav />
          <Link href="/" className="shrink-0" aria-label={`${site.brandName} home`}>
            <Image
              src="/brand/logo-horizontal.png"
              alt={site.legalName}
              width={860}
              height={200}
              priority
              className="h-9 w-auto sm:h-14"
            />
          </Link>
        </div>

        <NavLinks />

        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href={`tel:${site.contact.telephone.e164}`}
            className="hidden items-center gap-2 text-sm font-semibold text-ink-900 2xl:flex"
          >
            <Phone className="size-4 text-orange-700" aria-hidden />
            {site.contact.telephone.display}
          </a>
          <CartButton />
          <Link
            href="/book-inspection"
            className="hidden h-10 items-center rounded-full bg-ink-900 px-5 text-sm font-semibold text-white shadow-soft transition-colors hover:bg-ink-800 sm:inline-flex"
          >
            Book Free Inspection
          </Link>
        </div>
      </div>
    </header>
  );
}
