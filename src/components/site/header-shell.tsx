"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * Sticky wrapper for the floating nav. Takes no layout space (negative margin), so the page's
 * first section — dark hero or light header — runs underneath the translucent pill.
 * After scrolling a little, the pill becomes more opaque so links stay readable over content.
 */
export function HeaderShell({ children }: { children: React.ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      // Exactly --nav-space tall: the negative margin below then cancels the header's own
      // height, so the first section slides under the pill but never over the announcement bar.
      className="pointer-events-none sticky top-0 z-40 h-[var(--nav-space)] px-3 pt-3 sm:px-5 sm:pt-4"
      style={{ marginBottom: "calc(var(--nav-space) * -1)" }}
    >
      <div
        data-scrolled={scrolled || undefined}
        className={cn(
          "pointer-events-auto relative mx-auto max-w-7xl rounded-full",
          "border border-white/70 bg-white/85 backdrop-blur-xl backdrop-saturate-150",
          "shadow-[0_10px_40px_-12px_rgb(12_30_40/0.35),0_4px_24px_-10px_rgb(253_102_0/0.35)]",
          "transition-[background-color,box-shadow] duration-300",
          "data-scrolled:bg-white/92 data-scrolled:shadow-[0_12px_40px_-14px_rgb(12_30_40/0.45),0_6px_28px_-12px_rgb(253_102_0/0.45)]",
        )}
      >
        {/* thin orange highlight along the top edge */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-10 -top-px h-px bg-gradient-to-r from-transparent via-orange-400/80 to-transparent"
        />
        {children}
      </div>
    </header>
  );
}
