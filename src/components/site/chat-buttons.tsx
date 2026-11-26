import { MessageCircle, Phone } from "lucide-react";

import { site } from "@/config/site";

/** Floating Messenger / Viber shortcuts (bottom-right). */
export function ChatButtons() {
  const viber = `viber://chat?number=${encodeURIComponent(site.social.viber)}`;
  return (
    <div className="fixed right-4 bottom-4 z-30 flex flex-col items-end gap-2 sm:right-6 sm:bottom-6 print:hidden">
      <a
        href={viber}
        className="flex size-12 items-center justify-center rounded-full bg-[#7360f2] text-white shadow-lift transition-transform hover:scale-105"
        aria-label="Chat with us on Viber"
        title="Viber"
      >
        <Phone className="size-5" aria-hidden />
      </a>
      <a
        href={site.social.messenger}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-12 items-center gap-2 rounded-full bg-ink-900 pr-5 pl-4 text-sm font-semibold text-white shadow-lift transition-transform hover:scale-105"
        aria-label="Chat with us on Messenger"
      >
        <MessageCircle className="size-5 text-orange-400" aria-hidden />
        <span className="hidden sm:inline">Chat with us</span>
      </a>
    </div>
  );
}
