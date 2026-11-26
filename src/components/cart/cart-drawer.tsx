"use client";

import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { ProductVisual } from "@/components/product/product-visual";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cartSubtotal, MAX_LINE_QUANTITY, type CartLine } from "@/lib/cart/lines";
import { useCart } from "@/lib/cart/store";
import { formatPHP } from "@/lib/money";

/** Reads the saved basket from localStorage after mount (keeps SSR markup stable). */
export function CartHydrator() {
  useEffect(() => {
    void useCart.persist.rehydrate();
  }, []);
  return null;
}

export function colorLabel(line: Pick<CartLine, "colorName" | "customColorCode">) {
  if (line.colorName && line.customColorCode) return `${line.colorName} (${line.customColorCode})`;
  return line.colorName ?? line.customColorCode;
}

export function CartDrawer() {
  const open = useCart((s) => s.drawerOpen);
  const setOpen = useCart((s) => s.setDrawerOpen);
  const lines = useCart((s) => s.lines);
  const setQuantity = useCart((s) => s.setQuantity);
  const remove = useCart((s) => s.remove);
  const subtotal = cartSubtotal(lines);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="w-full gap-0 bg-ivory p-0 sm:max-w-md">
        <div className="border-b border-sand-200 px-6 py-5">
          <SheetTitle className="text-lg font-bold text-ink-950">Your basket</SheetTitle>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-sand-100">
              <ShoppingBag className="size-6 text-ink-500" aria-hidden />
            </span>
            <p className="font-semibold text-ink-900">Your basket is empty</p>
            <p className="text-sm text-muted-foreground">
              Browse COVERALL paints and coatings, or ask us for a project quotation.
            </p>
            <Link
              href="/shop"
              onClick={() => setOpen(false)}
              className="mt-2 inline-flex h-11 items-center rounded-full bg-ink-900 px-6 text-sm font-semibold text-white"
            >
              Shop products
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y divide-sand-200 overflow-y-auto px-6">
              {lines.map((line) => (
                <li key={line.lineId} className="flex gap-4 py-5">
                  <ProductVisual
                    code={line.code}
                    name={line.name}
                    unit={line.unit}
                    imageUrl={line.imageUrl}
                    tint={line.colorHex}
                    sizes="80px"
                    className="size-20 shrink-0 rounded-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          href={`/shop/${line.slug}`}
                          onClick={() => setOpen(false)}
                          className="font-semibold text-ink-950 hover:underline"
                        >
                          {line.name}
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          {[line.code, colorLabel(line), `per ${line.unit}`]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <p className="shrink-0 text-sm font-semibold text-ink-950">
                        {formatPHP(line.unitPriceCentavos * line.quantity)}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <QuantityStepper
                        value={line.quantity}
                        onChange={(q) => setQuantity(line.lineId, q)}
                        label={line.name}
                      />
                      <button
                        type="button"
                        onClick={() => remove(line.lineId)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-ink-500 hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" aria-hidden />
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="space-y-4 border-t border-sand-200 bg-white px-6 py-5">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-ink-700">Subtotal (VAT incl.)</span>
                <span className="text-xl font-bold text-ink-950">{formatPHP(subtotal)}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Delivery fee is calculated at checkout. Custom colors are confirmed by our team
                before production.
              </p>
              <div className="grid gap-2">
                <Link
                  href="/checkout"
                  onClick={() => setOpen(false)}
                  className="flex h-12 items-center justify-center rounded-full bg-orange-500 font-semibold text-ink-950 transition-colors hover:bg-orange-400"
                >
                  Checkout
                </Link>
                <Link
                  href="/basket"
                  onClick={() => setOpen(false)}
                  className="flex h-11 items-center justify-center rounded-full text-sm font-semibold text-ink-900 ring-1 ring-sand-300 hover:bg-sand-100"
                >
                  View basket
                </Link>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

export function QuantityStepper({
  value,
  onChange,
  label,
  size = "sm",
}: {
  value: number;
  onChange: (value: number) => void;
  label: string;
  size?: "sm" | "lg";
}) {
  const h = size === "lg" ? "h-12" : "h-9";
  return (
    <div
      className={`inline-flex ${h} items-center rounded-full bg-white ring-1 ring-sand-300`}
      role="group"
      aria-label={`Quantity for ${label}`}
    >
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        className="flex h-full w-9 items-center justify-center rounded-l-full text-ink-700 hover:bg-sand-100 disabled:opacity-40"
        aria-label="Decrease quantity"
      >
        <Minus className="size-3.5" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_LINE_QUANTITY}
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 1)}
        className="h-full w-12 [appearance:textfield] bg-transparent text-center text-sm font-semibold text-ink-950 outline-none [&::-webkit-inner-spin-button]:appearance-none"
        aria-label="Quantity"
      />
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= MAX_LINE_QUANTITY}
        className="flex h-full w-9 items-center justify-center rounded-r-full text-ink-700 hover:bg-sand-100 disabled:opacity-40"
        aria-label="Increase quantity"
      >
        <Plus className="size-3.5" />
      </button>
    </div>
  );
}
