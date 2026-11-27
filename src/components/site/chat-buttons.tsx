import { MessageCircle } from "lucide-react";
import Link from "next/link";

/** Floating "Message us" button (bottom-right) → the contact form. */
export function ChatButtons() {
  return (
    <Link
      href="/contact#message"
      className="fixed right-4 bottom-4 z-30 flex h-12 items-center gap-2 rounded-full bg-ink-900 pr-5 pl-4 text-sm font-semibold text-white shadow-lift transition-transform hover:-translate-y-0.5 sm:right-6 sm:bottom-6 print:hidden"
      aria-label="Message us"
    >
      <MessageCircle className="size-5 text-orange-400" aria-hidden />
      Message us
    </Link>
  );
}
