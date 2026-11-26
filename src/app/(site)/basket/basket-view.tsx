"use client";

import { ArrowRight, ShieldCheck, ShoppingBag, Trash2, Truck } from "lucide-react";
import Link from "next/link";

import { colorLabel, QuantityStepper } from "@/components/cart/cart-drawer";
import { ProductVisual } from "@/components/product/product-visual";
import { cartCount, cartSubtotal } from "@/lib/cart/lines";
import { useCart } from "@/lib/cart/store";
import { formatPHP } from "@/lib/money";

export function BasketView() {
  const hydrated = useCart((s) => s.hydrated);
  const lines = useCart((s) => s.lines);
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);

  if (!hydrated) {
    return <div className="h-80 animate-pulse rounded-3xl bg-white" aria-busy />;
  }

  if (lines.length === 0) {
    return (
      <div className="rounded-3xl border border-sand-200 bg-white p-12 text-center shadow-soft">
        <ShoppingBag className="mx-auto size-10 text-ink-300" aria-hidden />
        <h2 className="mt-5 text-xl font-bold text-ink-950">Your basket is empty</h2>
        <p className="mt-2 text-muted-foreground">
          Browse our paints and coatings, or send us a quotation request for project volumes.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/shop"
            className="inline-flex h-12 items-center justify-center rounded-full bg-orange-500 px-7 font-semibold text-ink-950 hover:bg-orange-400"
          >
            Shop products
          </Link>
          <Link
            href="/request-quote"
            className="inline-flex h-12 items-center justify-center rounded-full px-7 font-semibold text-ink-900 ring-1 ring-sand-300 hover:bg-sand-100"
          >
            Request a quote
          </Link>
        </div>
      </div>
    );
  }

  const subtotal = cartSubtotal(lines);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <ul className="divide-y divide-sand-200 rounded-3xl border border-sand-200 bg-white px-5 shadow-soft sm:px-8">
        {lines.map((line) => (
          <li key={line.lineId} className="flex gap-4 py-6 sm:gap-6">
            <Link href={`/shop/${line.slug}`} className="shrink-0">
              <ProductVisual
                code={line.code}
                name={line.name}
                unit={line.unit}
                tint={line.colorHex}
                imageUrl={line.imageUrl}
                className="size-24 rounded-2xl sm:size-28"
                sizes="112px"
              />
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex flex-col justify-between gap-1 sm:flex-row sm:gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-orange-700">{line.code}</p>
                  <Link
                    href={`/shop/${line.slug}`}
                    className="font-semibold text-ink-950 hover:underline"
                  >
                    {line.name}
                  </Link>
                  {colorLabel(line) && (
                    <p className="mt-1 flex items-center gap-2 text-sm text-ink-700">
                      {line.colorHex && (
                        <span
                          className="size-3.5 rounded-full ring-1 ring-black/15"
                          style={{ background: line.colorHex }}
                          aria-hidden
                        />
                      )}
                      {colorLabel(line)}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatPHP(line.unitPriceCentavos)} per {line.unit}
                  </p>
                </div>
                <p className="font-bold text-ink-950 tabular-nums sm:text-right">
                  {formatPHP(line.unitPriceCentavos * line.quantity)}
                </p>
              </div>
              <div className="mt-auto flex items-center justify-between pt-4">
                <QuantityStepper
                  value={line.quantity}
                  onChange={(q) => setQuantity(line.lineId, q)}
                  label={line.name}
                />
                <button
                  type="button"
                  onClick={() => remove(line.lineId)}
                  className="inline-flex items-center gap-1 text-sm font-medium text-ink-500 hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden /> Remove
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside className="h-fit space-y-4 rounded-3xl border border-sand-200 bg-white p-6 shadow-soft lg:sticky lg:top-28">
        <h2 className="text-lg font-bold text-ink-950">Order summary</h2>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-ink-700">Items ({cartCount(lines)})</dt>
            <dd className="font-semibold text-ink-950 tabular-nums">{formatPHP(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-ink-700">Delivery</dt>
            <dd className="text-ink-700">Calculated at checkout</dd>
          </div>
        </dl>
        <div className="flex items-baseline justify-between border-t border-sand-200 pt-4">
          <span className="font-semibold text-ink-950">Subtotal</span>
          <span className="text-2xl font-extrabold text-ink-950 tabular-nums">
            {formatPHP(subtotal)}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">Prices include 12% VAT.</p>
        <Link
          href="/checkout"
          className="flex h-12 items-center justify-center gap-2 rounded-full bg-orange-500 font-semibold text-ink-950 transition-colors hover:bg-orange-400"
        >
          Proceed to checkout <ArrowRight className="size-4" aria-hidden />
        </Link>
        <ul className="space-y-2 border-t border-sand-200 pt-4 text-xs text-ink-700">
          <li className="flex gap-2">
            <Truck className="size-4 shrink-0 text-orange-700" aria-hidden />
            Delivery nationwide, or free pick-up at our Naic plant
          </li>
          <li className="flex gap-2">
            <ShieldCheck className="size-4 shrink-0 text-orange-700" aria-hidden />
            Custom colors are confirmed by our team before production
          </li>
        </ul>
      </aside>
    </div>
  );
}
