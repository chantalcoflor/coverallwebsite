import { ArrowRight, Info } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/site/page-header";
import { getPaintSystems } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Paint System Recommender",
  description:
    "Find the right COVERALL coating system for concrete roof decks, metal roofs, steel structures, floors, water tanks and high-temperature surfaces.",
  alternates: { canonical: "/paint-systems" },
};

const ROLE_LABEL: Record<string, string> = {
  SURFACE_PREP: "Surface prep",
  SEALER: "Sealer",
  PRIMER: "Primer",
  INTERMEDIATE: "Intermediate",
  TOPCOAT: "Topcoat",
  WATERPROOFING: "Waterproofing",
};

export default async function PaintSystemsPage() {
  const systems = await getPaintSystems();

  return (
    <>
      <PageHeader
        eyebrow="Paint system recommender"
        title={
          <>
            What are you <span className="accent-serif text-orange-700">coating?</span>
          </>
        }
        intro="Pick your surface to see the COVERALL products our applicators use, in order. Every site is different, so for projects we recommend a free inspection before you buy."
        crumbs={[{ label: "Paint Systems" }]}
      >
        <nav aria-label="Surfaces" className="mt-8 flex flex-wrap gap-2">
          {systems.map((s) => (
            <a
              key={s.surface}
              href={`#${s.surface}`}
              className="rounded-full border border-sand-300 bg-white px-4 py-2 text-sm font-semibold text-ink-900 transition-colors hover:border-orange-500 hover:bg-orange-50"
            >
              {s.title}
            </a>
          ))}
        </nav>
      </PageHeader>

      <div className="mx-auto max-w-5xl space-y-8 px-4 py-14 sm:px-6 lg:px-8">
        {systems.map((s) => (
          <section
            key={s.id}
            id={s.surface}
            className="scroll-mt-32 overflow-hidden rounded-3xl border border-sand-200 bg-white shadow-soft"
          >
            <div className="border-b border-sand-100 bg-ink-900 px-6 py-5 text-white sm:px-8">
              <h2 className="text-xl font-bold">{s.title}</h2>
              {s.description && <p className="mt-1 text-sm text-ink-200">{s.description}</p>}
            </div>
            <ol className="divide-y divide-sand-100">
              {s.steps.map((step, i) => (
                <li key={`${s.id}-${i}`} className="flex gap-5 px-6 py-5 sm:px-8">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-orange-500 text-sm font-bold text-ink-950">
                    {i + 1}
                  </span>
                  <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-semibold tracking-wide text-orange-700 uppercase">
                        {ROLE_LABEL[step.role] ?? step.role}
                        {step.coats ? ` · ${step.coats} coat${step.coats > 1 ? "s" : ""}` : ""}
                      </p>
                      <p className="mt-0.5 font-semibold text-ink-950">
                        {step.product.code && (
                          <span className="text-ink-500">{step.product.code} </span>
                        )}
                        {step.product.name}
                      </p>
                      {step.note && (
                        <p className="mt-1 text-sm text-muted-foreground">{step.note}</p>
                      )}
                    </div>
                    <Link
                      href={`/shop/${step.product.slug}`}
                      className="group inline-flex items-center gap-1.5 text-sm font-semibold text-ink-900 hover:text-orange-700"
                    >
                      View product
                      <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ))}

        <div className="flex gap-3 rounded-2xl bg-sand-100 p-6 text-sm leading-relaxed text-ink-800">
          <Info className="mt-0.5 size-4 shrink-0 text-orange-700" aria-hidden />
          <p>
            These are general guides. Surface condition, exposure and use change the right system.{" "}
            <Link href="/book-inspection" className="font-semibold text-orange-700 underline">
              Book a free site inspection
            </Link>{" "}
            and our team will specify and quote the system for your project.
          </p>
        </div>
      </div>
    </>
  );
}
