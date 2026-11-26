import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { storeConfig } from "@/config/store";

export function AnnouncementBar() {
  const { enabled, text, href } = storeConfig.announcement;
  if (!enabled) return null;
  return (
    <div className="bg-orange-500 text-ink-950">
      <Link
        href={href}
        className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-2 text-center text-xs font-semibold sm:text-sm"
      >
        {text}
        <ArrowRight className="size-3.5 shrink-0" aria-hidden />
      </Link>
    </div>
  );
}
