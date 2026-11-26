import { Mail, MapPin, Phone } from "lucide-react";
import { cacheLife } from "next/cache";
import Image from "next/image";
import Link from "next/link";

import { site } from "@/config/site";
import { companyProfile } from "@/data/company-profile";

/** Cached so the static shell can include the year (Cache Components forbids raw `new Date()`). */
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

export function SiteFooter() {
  return (
    <footer className="bg-ink-950 text-ink-200">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 md:grid-cols-12 lg:px-8">
        <div className="md:col-span-5">
          <Image
            src="/brand/logo-horizontal-light.png"
            alt={site.legalName}
            width={860}
            height={200}
            className="h-12 w-auto"
          />
          <p className="mt-6 max-w-sm text-sm leading-relaxed text-ink-300">
            Manufacturer of COVERALL paints and protective coatings, and waterproofing contractor
            serving clients across the Philippines since {site.foundedYear}.
          </p>
          <a
            href={companyProfile.pdf.href}
            className="mt-6 inline-flex text-sm font-semibold text-orange-400 underline-offset-4 hover:underline"
            download
          >
            Download company profile (PDF)
          </a>
        </div>

        <div className="md:col-span-4">
          <h2 className="text-sm font-semibold tracking-wide text-white">Contact</h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex gap-3">
              <MapPin className="mt-0.5 size-4 shrink-0 text-orange-400" aria-hidden />
              <span>{site.address.full}</span>
            </li>
            <li className="flex gap-3">
              <Phone className="mt-0.5 size-4 shrink-0 text-orange-400" aria-hidden />
              <span className="flex flex-col gap-1">
                {[...site.contact.telephones, ...site.contact.mobiles].map((p) => (
                  <a key={p.e164} href={`tel:${p.e164}`} className="hover:text-white">
                    {p.display}
                  </a>
                ))}
              </span>
            </li>
            <li className="flex gap-3">
              <Mail className="mt-0.5 size-4 shrink-0 text-orange-400" aria-hidden />
              <a href={`mailto:${site.contact.email}`} className="break-all hover:text-white">
                {site.contact.email}
              </a>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <h2 className="text-sm font-semibold tracking-wide text-white">Follow us</h2>
          <ul className="mt-4 space-y-3 text-sm">
            <li>
              <a href={site.social.facebook} className="hover:text-white" rel="noopener">
                Facebook
              </a>
            </li>
            <li>
              <a href={site.social.instagram} className="hover:text-white" rel="noopener">
                Instagram
              </a>
            </li>
            <li>
              <Link href="/book-inspection" className="hover:text-white">
                Book a free site inspection
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-6 text-xs text-ink-300 sm:px-6 lg:px-8">
          © <CopyrightYear /> {site.legalName}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
