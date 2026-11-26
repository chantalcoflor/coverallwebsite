import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { getStoreSettings } from "@/lib/settings";

/** Top banner; text and link are editable through /api/v1/settings/announcement. */
export async function AnnouncementBar() {
  const { enabled, text, href } = (await getStoreSettings()).announcement;
  if (!enabled) return null;
  const external = /^https?:\/\//.test(href);
  const className =
    "mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-2 text-center text-xs font-semibold sm:text-sm";
  return (
    <div className="bg-orange-500 text-ink-950">
      {external ? (
        <a href={href} className={className} rel="noopener">
          {text}
          <ArrowRight className="size-3.5 shrink-0" aria-hidden />
        </a>
      ) : (
        <Link href={href} className={className}>
          {text}
          <ArrowRight className="size-3.5 shrink-0" aria-hidden />
        </Link>
      )}
    </div>
  );
}
