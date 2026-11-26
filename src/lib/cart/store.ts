"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { addLine, setLineQuantity, type CartLine, type NewCartLine } from "./lines";

interface CartState {
  lines: CartLine[];
  /** True once localStorage has been read (avoids SSR/client mismatch) */
  hydrated: boolean;
  drawerOpen: boolean;
  add: (item: NewCartLine, quantity: number) => void;
  setQuantity: (lineId: string, quantity: number) => void;
  remove: (lineId: string) => void;
  clear: () => void;
  setDrawerOpen: (open: boolean) => void;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      hydrated: false,
      drawerOpen: false,
      add: (item, quantity) => set((s) => ({ lines: addLine(s.lines, item, quantity) })),
      setQuantity: (lineId, quantity) =>
        set((s) => ({ lines: setLineQuantity(s.lines, lineId, quantity) })),
      remove: (lineId) => set((s) => ({ lines: s.lines.filter((l) => l.lineId !== lineId) })),
      clear: () => set({ lines: [] }),
      setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
    }),
    {
      name: "cppmi-cart",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ lines: s.lines }),
      skipHydration: true,
      onRehydrateStorage: () => () => useCart.setState({ hydrated: true }),
    },
  ),
);
