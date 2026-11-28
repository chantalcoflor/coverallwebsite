import { GraduationCap, HandCoins, Wallet, Wrench } from "lucide-react";
import type { Metadata } from "next";

import { ContactAside } from "@/components/forms/contact-aside";
import { PageHeader } from "@/components/site/page-header";

import { AgentForm } from "./agent-form";

export const metadata: Metadata = {
  title: "Become a COVERALL Agent",
  description:
    "Refer waterproofing projects to COVERALL and earn a commission on every job. Free to join — our crews inspect, quote and do the work.",
  alternates: { canonical: "/agents" },
};

// TODO: client to confirm agent commission terms and the perks listed here.
const benefits = [
  {
    icon: HandCoins,
    title: "Commission per project",
    body: "Earn on every waterproofing project you refer, paid once the client pays.",
  },
  {
    icon: Wrench,
    title: "We do the technical work",
    body: "Free site inspection, the quotation and the application by our own crews.",
  },
  {
    icon: Wallet,
    title: "No capital needed",
    body: "Free to join. No stock to buy, no store needed.",
  },
  {
    icon: GraduationCap,
    title: "Training & materials",
    body: "Product training, data sheets and project photos to show your clients.",
  },
];

const steps = [
  ["Sign up", "Fill in the form below. We'll call to walk you through the program."],
  ["Refer a project", "Send the client's details or a few site photos. We book an inspection."],
  ["Earn", "Our crews do the waterproofing. You're paid once the project is paid."],
] as const;

export default function AgentsPage() {
  return (
    <>
      <PageHeader
        tone="ink"
        compact
        eyebrow="Agent program"
        title={
          <>
            Become a <span className="accent-serif text-orange-400">COVERALL</span> agent
          </>
        }
        intro="Bring us waterproofing projects — roof decks, slabs, water tanks, buildings — and earn a commission on every job that goes ahead."
        crumbs={[{ label: "Become an Agent" }]}
      />
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map(({ icon: Icon, title, body }) => (
            <li key={title} className="rounded-3xl border border-sand-200 bg-white p-6">
              <Icon className="size-5 text-orange-700" aria-hidden />
              <h2 className="mt-4 font-bold text-ink-950">{title}</h2>
              <p className="mt-1 text-sm text-ink-800">{body}</p>
            </li>
          ))}
        </ul>
        <ol className="mt-4 grid gap-4 rounded-3xl bg-orange-50 p-6 sm:grid-cols-3 sm:p-8">
          {steps.map(([title, body], i) => (
            <li key={title} className="flex gap-4">
              <span
                aria-hidden
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-orange-500 text-lg font-extrabold text-ink-950"
              >
                {i + 1}
              </span>
              <div>
                <h2 className="font-bold text-ink-950">{title}</h2>
                <p className="mt-0.5 text-sm text-ink-800">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:px-8">
        <AgentForm />
        <ContactAside />
      </div>
    </>
  );
}
