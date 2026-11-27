import { Phone, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { CartButton } from "@/components/cart/cart-button";
import { site } from "@/config/site";

import { HeaderShell } from "./header-shell";
import { MobileNav } from "./mobile-nav";
import { NavLinks } from "./nav-links";

/**
 * Floating glass navigation: a translucent pill that hovers over the page (content scrolls
 * underneath, blurred), with an orange glow accent. Pages reserve its height with the
 * `pt-nav` utility on their first section.
 */
export function SiteHeader() {
  return (
    <HeaderShell>
      <div className="flex h-16 items-center justify-between gap-3 pr-2 pl-3 sm:h-[4.25rem] sm:pr-2.5 sm:pl-5">
        <div className="flex min-w-0 items-center gap-1">
          <MobileNav />
          <Link href="/" className="shrink-0" aria-label={`${site.brandName} home`}>
            <Image
              src="/brand/logo-horizontal.png"
              alt={site.legalName}
              width={860}
              height={200}
              priority
              className="h-8 w-auto sm:h-10"
            />
          </Link>
        </div>

        <NavLinks />

        <div className="flex items-center gap-1 sm:gap-1.5">
          <Link
            href="/shop"
            className="inline-flex size-10 items-center justify-center rounded-full text-ink-900 transition-colors hover:bg-ink-900/5"
            aria-label="Search products"
          >
            <Search className="size-[1.15rem]" />
          </Link>
          <a
            href={`tel:${site.contact.telephone.e164}`}
            className="hidden size-10 items-center justify-center rounded-full text-ink-900 transition-colors hover:bg-ink-900/5 md:inline-flex"
            aria-label={`Call ${site.contact.telephone.display}`}
            title={site.contact.telephone.display}
          >
            <Phone className="size-[1.15rem]" />
          </a>
          <CartButton />
          <Link
            href="/book-inspection"
            className="ml-1 hidden h-11 items-center rounded-full bg-orange-500 px-5 text-sm font-semibold text-ink-950 shadow-[0_8px_24px_-8px_rgb(253_102_0/0.75)] transition-all hover:-translate-y-px hover:bg-orange-400 sm:inline-flex"
          >
            Free inspection
          </Link>
        </div>
      </div>
    </HeaderShell>
  );
}
