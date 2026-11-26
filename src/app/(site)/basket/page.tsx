import type { Metadata } from "next";

import { PageHeader } from "@/components/site/page-header";

import { BasketView } from "./basket-view";

export const metadata: Metadata = {
  title: "Your Basket",
  robots: { index: false },
};

export default function BasketPage() {
  return (
    <>
      <PageHeader compact title="Your basket" crumbs={[{ label: "Basket" }]} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <BasketView />
      </div>
    </>
  );
}
