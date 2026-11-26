"use client";

import { Cookie } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";

import {
  CONSENT_CHANGED_EVENT,
  OPEN_CONSENT_EVENT,
  readConsent,
  saveConsent,
  type Consent,
} from "@/lib/analytics";

const GA4_ID = process.env.NEXT_PUBLIC_GA4_ID;
const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;
const ANALYTICS_CONFIGURED = Boolean(GA4_ID || PIXEL_ID);

function subscribe(cb: () => void) {
  window.addEventListener(CONSENT_CHANGED_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(CONSENT_CHANGED_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Current consent; `undefined` during SSR / before hydration. */
function useConsent(): Consent | null | undefined {
  return useSyncExternalStore(subscribe, readConsent, () => undefined);
}

/**
 * Cookie banner + consent-gated GA4 / Meta Pixel. Nothing tracking-related loads until the
 * visitor accepts. With no analytics IDs configured, no banner is shown at all.
 */
export function ConsentAndAnalytics() {
  const consent = useConsent();
  const [reopened, setReopened] = useState(false);

  useEffect(() => {
    const open = () => setReopened(true);
    window.addEventListener(OPEN_CONSENT_EVENT, open);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, open);
  }, []);

  if (!ANALYTICS_CONFIGURED) return null;
  const showBanner = consent === null || reopened;

  return (
    <>
      {consent === "accepted" && <Trackers />}
      {showBanner && (
        <div
          role="dialog"
          aria-live="polite"
          aria-label="Cookie preferences"
          className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-2xl rounded-2xl border border-sand-200 bg-white p-5 shadow-lift sm:inset-x-6 sm:bottom-6 print:hidden"
        >
          <div className="flex gap-3">
            <Cookie className="mt-0.5 size-5 shrink-0 text-orange-700" aria-hidden />
            <div className="text-sm leading-relaxed text-ink-800">
              <p className="font-semibold text-ink-950">Cookies</p>
              <p className="mt-1">
                We use necessary cookies to run the store (like your basket). With your OK we also
                use analytics cookies (Google Analytics, Meta) to understand visits and improve our
                ads. See our{" "}
                <Link href="/legal/privacy" className="font-semibold text-orange-700 underline">
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => {
                saveConsent("declined");
                setReopened(false);
              }}
              className="h-10 rounded-full px-5 text-sm font-semibold text-ink-900 ring-1 ring-sand-300 hover:bg-sand-100"
            >
              Only necessary
            </button>
            <button
              type="button"
              onClick={() => {
                saveConsent("accepted");
                setReopened(false);
              }}
              className="h-10 rounded-full bg-ink-900 px-5 text-sm font-semibold text-white hover:bg-ink-800"
            >
              Accept analytics
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function Trackers() {
  return (
    <>
      {GA4_ID && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${GA4_ID}',{send_page_view:false});`}
          </Script>
        </>
      )}
      {PIXEL_ID && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${PIXEL_ID}');`}
        </Script>
      )}
      <Suspense fallback={null}>
        <PageViews />
      </Suspense>
    </>
  );
}

/** One page_view / PageView per client-side navigation. */
function PageViews() {
  const pathname = usePathname();
  useEffect(() => {
    const t = setTimeout(() => {
      window.gtag?.("event", "page_view", {
        page_path: pathname,
        page_location: window.location.href,
      });
      window.fbq?.("track", "PageView");
    }, 300);
    return () => clearTimeout(t);
  }, [pathname]);
  return null;
}
