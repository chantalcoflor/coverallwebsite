import { ArrowRight, Phone } from "lucide-react";
import Link from "next/link";

import { site } from "@/config/site";
import { getStoreSettings } from "@/lib/settings";

/**
 * Top banner. Text and link are editable through /api/v1/settings/announcement.
 * Layout: [FREE] message · [Book now →] · ☎ phone. A leading all-caps word ("FREE") becomes a
 * badge; a trailing "— call (02) …" in older texts is moved into the tap-to-call link.
 * Contrast: ink-950 on orange-500 ≈ 6:1, white / orange-400 on ink-950 ≥ 7:1.
 */
export async function AnnouncementBar() {
  const { enabled, text, href } = (await getStoreSettings()).announcement;
  if (!enabled) return null;

  const message = text.replace(/\s*[—–-]\s*call\s*[\d()+\s-]+$/i, "").trim();
  const badge = /^([A-Z]{3,10})\s+(.+)$/.exec(message);
  const external = /^https?:\/\//.test(href);
  const cta = (
    <>
      Book now
      <ArrowRight
        className="size-3.5 transition-transform group-hover:translate-x-0.5"
        aria-hidden
      />
    </>
  );
  const ctaClass =
    "group inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-ink-950 px-3.5 text-xs font-bold text-white transition-colors hover:bg-ink-800 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-orange-500 focus-visible:outline-none";

  return (
    <aside
      aria-label="Announcement"
      className="relative z-50 bg-orange-500 text-ink-950 print:hidden"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-3 gap-y-1.5 px-4 py-2 sm:flex-nowrap">
        <p className="flex min-w-0 items-center gap-2 text-center text-[0.8125rem] leading-snug font-semibold sm:text-sm">
          {badge ? (
            <>
              <span className="shrink-0 rounded-full bg-ink-950 px-2 py-0.5 text-[0.6875rem] font-extrabold tracking-wider text-orange-400">
                {badge[1]}
              </span>
              <span>{badge[2]}</span>
            </>
          ) : (
            message
          )}
        </p>
        <span aria-hidden className="hidden h-4 w-px bg-ink-950/25 sm:block" />
        <div className="flex items-center gap-2">
          {external ? (
            <a href={href} rel="noopener" className={ctaClass}>
              {cta}
            </a>
          ) : (
            <Link href={href} className={ctaClass}>
              {cta}
            </Link>
          )}
          <a
            href={`tel:${site.contact.telephone.e164}`}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2 text-[0.8125rem] font-semibold underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-ink-950 focus-visible:outline-none sm:text-sm"
          >
            <Phone className="size-3.5" aria-hidden />
            <span className="sr-only">Call </span>
            {site.contact.telephone.display}
          </a>
        </div>
      </div>
    </aside>
  );
}
