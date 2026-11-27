import { Download, Eye, Factory, Target, Users } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { PageHeader } from "@/components/site/page-header";
import { site } from "@/config/site";
import { companyProfile } from "@/data/company-profile";

export const metadata: Metadata = {
  title: "About CPPMI",
  description: `${site.legalName} — manufacturer of COVERALL paints and protective coatings and waterproofing contractor in Naic, Cavite since ${site.foundedYear}.`,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <PageHeader
        tone="ink"
        eyebrow="About us"
        title={
          <>
            A family company that has covered the Philippines{" "}
            <span className="accent-serif text-orange-400">since {site.foundedYear}</span>
          </>
        }
        crumbs={[{ label: "About" }]}
      />

      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:px-8">
        <div className="space-y-5 text-lg leading-relaxed text-ink-800 lg:col-span-7">
          {companyProfile.about.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
          <div className="flex flex-col gap-3 pt-4 sm:flex-row">
            <a
              href={companyProfile.pdf.href}
              target="_blank"
              rel="noopener"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink-900 px-6 text-sm font-semibold text-white hover:bg-ink-800"
            >
              <Eye className="size-4" aria-hidden /> View company profile
            </a>
            <a
              href={companyProfile.pdf.href}
              download
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold text-ink-900 ring-1 ring-sand-300 hover:bg-sand-100"
            >
              <Download className="size-4" aria-hidden /> Download PDF ({companyProfile.pdf.pages}{" "}
              pages)
            </a>
          </div>
        </div>
        <div className="lg:col-span-5">
          <div className="relative aspect-square overflow-hidden rounded-3xl shadow-lift">
            <Image
              src="/images/hero-rooftop-ducts.jpg"
              alt="Rooftop ducts coated by CPPMI"
              fill
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="object-cover"
            />
          </div>
          <dl className="mt-6 grid grid-cols-3 gap-3 text-center">
            {[
              { icon: Factory, v: String(site.foundedYear), l: "Founded" },
              { icon: Users, v: `${site.employees}`, l: "Employees" },
              { icon: Target, v: `${site.clientAccounts}+`, l: "Accounts" },
            ].map(({ icon: Icon, v, l }) => (
              <div key={l} className="rounded-2xl border border-sand-200 bg-white p-4">
                <Icon className="mx-auto size-4 text-orange-700" aria-hidden />
                <dd className="mt-2 text-2xl font-extrabold text-ink-950">{v}</dd>
                <dt className="text-xs text-muted-foreground">{l}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-sand-100/60">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-2 lg:px-8">
          <div className="rounded-3xl bg-white p-8 shadow-soft sm:p-10">
            <p className="eyebrow text-orange-700">Mission</p>
            <ul className="mt-6 space-y-4">
              {companyProfile.mission.map((m, i) => (
                <li key={m} className="flex gap-4 text-ink-800">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-orange-500 text-xs font-bold text-ink-950">
                    {i + 1}
                  </span>
                  {m}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col justify-center rounded-3xl bg-ink-900 p-8 text-white sm:p-10">
            <p className="eyebrow text-orange-400">Vision</p>
            <blockquote className="mt-6 font-heading text-2xl leading-snug font-semibold sm:text-3xl">
              “{companyProfile.vision}”
            </blockquote>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <h2 className="text-3xl font-extrabold text-ink-950">What we do</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {Object.entries(companyProfile.services).map(([title, items]) => (
            <div key={title} className="rounded-3xl border border-sand-200 bg-white p-8">
              <h3 className="text-lg font-bold text-ink-950">{title}</h3>
              <ul className="mt-4 space-y-2 text-ink-700">
                {items.map((i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-orange-500" />
                    {i}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-10">
          <Link
            href="/services"
            className="font-semibold text-orange-700 underline-offset-4 hover:underline"
          >
            See all services →
          </Link>
        </p>
      </section>
    </>
  );
}
