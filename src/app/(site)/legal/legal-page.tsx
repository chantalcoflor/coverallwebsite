import { PageHeader } from "@/components/site/page-header";

/** Shared shell for legal pages. All legal copy is a DRAFT pending the client's legal review. */
export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <PageHeader eyebrow="Legal" title={title} crumbs={[{ label: title }]} />
      <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <p className="text-sm text-muted-foreground">Last updated {updated}</p>
        <div className="mt-8 space-y-6 leading-relaxed text-ink-800 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink-950 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
          {children}
        </div>
      </article>
    </>
  );
}
