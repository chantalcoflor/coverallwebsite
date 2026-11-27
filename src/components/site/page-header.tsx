import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

interface Crumb {
  href?: string;
  label: string;
}

/** Inner-page hero: breadcrumb, eyebrow, title, intro. `tone="ink"` for a dark band. */
export function PageHeader({
  eyebrow,
  title,
  intro,
  crumbs,
  tone = "light",
  compact = false,
  children,
}: {
  /** Less vertical padding — for pages where content should start above the fold */
  compact?: boolean;
  eyebrow?: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  crumbs?: Crumb[];
  tone?: "light" | "ink";
  children?: React.ReactNode;
}) {
  const ink = tone === "ink";
  return (
    <section
      className={cn(
        "relative isolate overflow-hidden border-b pt-nav",
        ink ? "border-transparent bg-ink-950 text-white" : "border-sand-200 bg-sand-100/60",
      )}
    >
      {ink && (
        <div
          aria-hidden
          className="absolute -top-40 -right-32 -z-10 size-[26rem] rounded-full bg-orange-500/15 blur-3xl"
        />
      )}
      <div
        className={cn(
          "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8",
          compact ? "py-8 sm:py-10" : "py-12 sm:py-16",
        )}
      >
        {crumbs && crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mb-6">
            <ol
              className={cn(
                "flex flex-wrap items-center gap-1.5 text-xs font-medium",
                ink ? "text-ink-300" : "text-ink-500",
              )}
            >
              <li>
                <Link href="/" className="hover:underline">
                  Home
                </Link>
              </li>
              {crumbs.map((c) => (
                <li key={c.label} className="flex items-center gap-1.5">
                  <ChevronRight className="size-3" aria-hidden />
                  {c.href ? (
                    <Link href={c.href} className="hover:underline">
                      {c.label}
                    </Link>
                  ) : (
                    <span aria-current="page" className={ink ? "text-white" : "text-ink-900"}>
                      {c.label}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        {eyebrow && (
          <p className={cn("eyebrow", ink ? "text-orange-400" : "text-orange-700")}>
            <span className={cn("h-px w-8", ink ? "bg-orange-400" : "bg-orange-700")} aria-hidden />
            {eyebrow}
          </p>
        )}
        <h1 className="mt-4 max-w-3xl text-3xl leading-tight font-extrabold sm:text-5xl">
          {title}
        </h1>
        {intro && (
          <div
            className={cn(
              "mt-5 max-w-2xl text-base leading-relaxed sm:text-lg",
              ink ? "text-ink-200" : "text-ink-700",
            )}
          >
            {intro}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
