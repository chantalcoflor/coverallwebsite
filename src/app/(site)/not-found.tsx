import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto flex max-w-2xl flex-col items-center px-4 pt-[calc(var(--nav-space)+3rem)] pb-16 text-center sm:pb-20">
      <p className="eyebrow text-orange-700">Error 404</p>
      <h1 className="mt-4 text-4xl font-extrabold text-ink-950 sm:text-5xl">
        This page has <span className="accent-serif text-orange-700">peeled off</span>
      </h1>
      <p className="mt-5 text-lg text-ink-700">
        We couldn&apos;t find what you were looking for. It may have moved, or the link may be
        mistyped.
      </p>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/shop"
          className="inline-flex h-12 items-center justify-center rounded-full bg-orange-500 px-7 font-semibold text-ink-950 hover:bg-orange-400"
        >
          Shop products
        </Link>
        <Link
          href="/contact"
          className="inline-flex h-12 items-center justify-center rounded-full px-7 font-semibold text-ink-900 ring-1 ring-sand-300 hover:bg-sand-100"
        >
          Contact us
        </Link>
      </div>
    </section>
  );
}
