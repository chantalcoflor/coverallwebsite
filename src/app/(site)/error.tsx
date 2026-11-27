"use client"; // Error boundaries must be Client Components

import Link from "next/link";
import { useEffect } from "react";

import { site } from "@/config/site";

export default function SiteError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="mx-auto flex max-w-2xl flex-col items-center px-4 pt-[calc(var(--nav-space)+3rem)] pb-16 text-center sm:pb-20">
      <p className="eyebrow text-orange-700">Something went wrong</p>
      <h1 className="mt-4 text-3xl font-extrabold text-ink-950 sm:text-4xl">
        Sorry — this page hit a snag
      </h1>
      <p className="mt-4 text-ink-700">
        Please try again. If it keeps happening, call us at {site.contact.telephone.display} and
        we&apos;ll help you directly.
        {error.digest && (
          <span className="mt-2 block text-xs text-muted-foreground">
            Reference: {error.digest}
          </span>
        )}
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex h-12 items-center justify-center rounded-full bg-orange-500 px-7 font-semibold text-ink-950 hover:bg-orange-400"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex h-12 items-center justify-center rounded-full px-7 font-semibold text-ink-900 ring-1 ring-sand-300 hover:bg-sand-100"
        >
          Go to the home page
        </Link>
      </div>
    </section>
  );
}
