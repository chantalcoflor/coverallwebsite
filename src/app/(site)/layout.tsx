import { CartDrawer, CartHydrator } from "@/components/cart/cart-drawer";
import { AnnouncementBar } from "@/components/site/announcement-bar";
import { ChatButtons } from "@/components/site/chat-buttons";
import { ConsentAndAnalytics } from "@/components/site/consent-and-analytics";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-ink-900 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <AnnouncementBar />
      <SiteHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <ChatButtons />
      <CartDrawer />
      <CartHydrator />
      <ConsentAndAnalytics />
    </>
  );
}
