import { Building2, Download } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { PageHeader } from "@/components/site/page-header";
import { companyProfile } from "@/data/company-profile";

export const metadata: Metadata = {
  title: "Projects & Clients",
  description:
    "CPPMI has completed waterproofing and protective-coating projects for malls, plants, logistics hubs and hospitals across the Philippines.",
  alternates: { canonical: "/projects" },
};

/*
 * Project case studies (Project model) will be published from the CRM/admin later.
 * Until then this page shows only what the 2026 company profile documents.
 */
export default function ProjectsPage() {
  return (
    <>
      <PageHeader
        tone="ink"
        eyebrow="Projects"
        title={
          <>
            Trusted on sites that <span className="accent-serif text-orange-400">can’t fail</span>
          </>
        }
        intro="From mall roof decks to plant floors and water tanks, CPPMI crews have applied COVERALL systems for over 200 client accounts."
        crumbs={[{ label: "Projects" }]}
      />

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-2 lg:px-8">
        <figure className="overflow-hidden rounded-3xl bg-white shadow-lift">
          <div className="relative aspect-square">
            <Image
              src="/images/hero-rooftop-ducts.jpg"
              alt="Rooftop air-conditioning ducts coated by CPPMI"
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
          <figcaption className="px-6 py-4 text-sm text-ink-700">
            Protective coating of rooftop ducts — from the CPPMI company profile.
          </figcaption>
        </figure>

        <div>
          <h2 className="text-2xl font-extrabold text-ink-950 sm:text-3xl">
            Clients from our completed-projects list (2021–2026)
          </h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {companyProfile.clients.map((c) => (
              <li
                key={c}
                className="flex items-center gap-3 rounded-2xl border border-sand-200 bg-white px-4 py-3 text-sm font-semibold text-ink-900"
              >
                <Building2 className="size-4 shrink-0 text-orange-700" aria-hidden />
                {c}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href={companyProfile.pdf.href}
              download
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink-900 px-6 text-sm font-semibold text-white hover:bg-ink-800"
            >
              <Download className="size-4" aria-hidden /> Full project list (company profile PDF)
            </a>
            <Link
              href="/book-inspection"
              className="inline-flex h-12 items-center justify-center rounded-full bg-orange-500 px-6 text-sm font-semibold text-ink-950 hover:bg-orange-400"
            >
              Start your project
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
