"use client";

import { Menu, Phone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";

import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { mainNav, secondaryNav } from "@/config/nav";
import { site } from "@/config/site";
import { cn } from "@/lib/utils";

import { isActivePath } from "./nav-links";

/** Reading the URL needs a Suspense boundary; the fallback is the same menu, unhighlighted. */
export function MobileNav() {
  return (
    <Suspense fallback={<MobileMenu pathname="" />}>
      <ActiveMobileMenu />
    </Suspense>
  );
}

function ActiveMobileMenu() {
  return <MobileMenu pathname={usePathname()} />;
}

function MobileMenu({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        className="inline-flex size-10 items-center justify-center rounded-full text-ink-900 hover:bg-ink-900/5 lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="size-5" />
      </SheetTrigger>
      <SheetContent side="left" className="w-[86%] gap-0 bg-ivory p-0 sm:max-w-sm">
        <div className="border-b border-sand-200 px-5 py-4">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <Image
            src="/brand/logo-horizontal.png"
            alt={site.legalName}
            width={860}
            height={200}
            className="h-10 w-auto"
          />
        </div>
        <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-0.5">
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={isActivePath(pathname, item.href) ? "page" : undefined}
                  className={cn(
                    "block rounded-xl px-3 py-3 text-base font-semibold text-ink-900",
                    isActivePath(pathname, item.href) ? "bg-sand-100" : "hover:bg-sand-100",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <ul className="mt-4 space-y-0.5 border-t border-sand-200 pt-4">
            {secondaryNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-xl px-3 py-2.5 text-sm font-medium text-ink-700 hover:bg-sand-100"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-3 border-t border-sand-200 p-5">
          <Link
            href="/book-inspection"
            onClick={() => setOpen(false)}
            className="flex h-11 items-center justify-center rounded-full bg-orange-500 text-sm font-semibold text-ink-950"
          >
            Book Free Inspection
          </Link>
          <a
            href={`tel:${site.contact.telephone.e164}`}
            className="flex items-center justify-center gap-2 text-sm font-semibold text-ink-900"
          >
            <Phone className="size-4 text-orange-700" aria-hidden />
            {site.contact.telephone.display}
          </a>
        </div>
      </SheetContent>
    </Sheet>
  );
}
