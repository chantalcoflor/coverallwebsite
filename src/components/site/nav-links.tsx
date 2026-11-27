"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { mainNav } from "@/config/nav";
import { cn } from "@/lib/utils";

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Reading the URL needs a Suspense boundary; the fallback is the same menu, unhighlighted. */
export function NavLinks() {
  return (
    <Suspense fallback={<NavList pathname="" />}>
      <ActiveNavLinks />
    </Suspense>
  );
}

function ActiveNavLinks() {
  return <NavList pathname={usePathname()} />;
}

function NavList({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Main" className="hidden items-center gap-0.5 lg:flex">
      {mainNav.map((item) => {
        const active = isActivePath(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors xl:px-4",
              active
                ? "bg-orange-500/15 text-ink-950 ring-1 ring-orange-500/25"
                : "text-ink-700 hover:bg-ink-900/5 hover:text-ink-950",
            )}
          >
            {active && <span aria-hidden className="size-1.5 rounded-full bg-orange-500" />}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
