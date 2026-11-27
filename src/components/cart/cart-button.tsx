"use client";

import { ShoppingBag } from "lucide-react";

import { cartCount } from "@/lib/cart/lines";
import { useCart } from "@/lib/cart/store";

export function CartButton() {
  const count = useCart((s) => (s.hydrated ? cartCount(s.lines) : 0));
  const setDrawerOpen = useCart((s) => s.setDrawerOpen);

  return (
    <button
      type="button"
      onClick={() => setDrawerOpen(true)}
      className="relative inline-flex size-10 items-center justify-center rounded-full text-ink-900 transition-colors hover:bg-ink-900/5"
      aria-label={count > 0 ? `Basket, ${count} item${count === 1 ? "" : "s"}` : "Basket"}
    >
      <ShoppingBag className="size-5" />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex min-w-5 items-center justify-center rounded-full bg-orange-500 px-1 text-[0.68rem] leading-5 font-bold text-ink-950 ring-2 ring-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </button>
  );
}
