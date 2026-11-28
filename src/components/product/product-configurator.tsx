"use client";

import { Calculator, Check, Info, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { createContext, use, useId, useMemo, useState } from "react";
import { toast } from "sonner";

import { QuantityStepper } from "@/components/cart/cart-drawer";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { trackAddToCart } from "@/lib/analytics";
import { clampQuantity, type NewCartLine } from "@/lib/cart/lines";
import { useCart } from "@/lib/cart/store";
import type { ProductDetail, ProductVariantDetail } from "@/lib/catalog";
import { formatPHP } from "@/lib/money";
import { cn } from "@/lib/utils";

import { ColorPicker } from "./color-picker";
import { ProductVisual } from "./product-visual";

/** What the configurator needs from a product (all serializable). */
export type ConfigurableProduct = Pick<
  ProductDetail,
  | "id"
  | "slug"
  | "code"
  | "name"
  | "unit"
  | "imageUrl"
  | "isQuoteOnly"
  | "isAvailable"
  | "hasColorSwatches"
  | "coverageSqmPerUnit"
  | "variants"
  | "colors"
>;

type SwatchKind = "WHITE" | "BLACK" | "CUSTOM";

const FIXED: Record<Exclude<SwatchKind, "CUSTOM">, { name: string; hex: string }> = {
  WHITE: { name: "White", hex: "#f7f6f2" },
  BLACK: { name: "Black", hex: "#1d1f20" },
};

export const MAX_COLOR_CODE_LENGTH = 40;

interface Ctx {
  product: ConfigurableProduct;
  kind: SwatchKind | null;
  setKind: (k: SwatchKind) => void;
  namedColor: string;
  setNamedColor: (c: string) => void;
  colorCode: string;
  setColorCode: (c: string) => void;
  /** Hex chosen in the color picker (cleared when a factory color is chosen) */
  pickedHex: string | null;
  setPickedHex: (hex: string | null) => void;
  quantity: number;
  setQuantity: (q: number) => void;
  variant: ProductVariantDetail | null;
  /** What the buyer pays per unit for the current choice (named colors can have their own price) */
  unitPrice: number | null;
  tint: string | null;
  colorReady: boolean;
}

const ConfiguratorContext = createContext<Ctx | null>(null);

function useConfigurator(): Ctx {
  const ctx = use(ConfiguratorContext);
  if (!ctx) throw new Error("Wrap in <ProductConfigurator>");
  return ctx;
}

export function ProductConfigurator({
  product,
  children,
}: {
  product: ConfigurableProduct;
  children: React.ReactNode;
}) {
  const [kind, setKind] = useState<SwatchKind | null>(null);
  const [namedColor, setNamedColor] = useState("");
  const [colorCode, setColorCode] = useState("");
  const [pickedHex, setPickedHex] = useState<string | null>(null);
  const [quantity, setQuantityRaw] = useState(1);

  const variant = useMemo(() => {
    if (!product.hasColorSwatches) {
      return product.variants.find((v) => v.kind === "STANDARD") ?? product.variants[0] ?? null;
    }
    return kind ? (product.variants.find((v) => v.kind === kind) ?? null) : null;
  }, [product, kind]);

  const tint =
    kind === "WHITE" || kind === "BLACK"
      ? FIXED[kind].hex
      : kind === "CUSTOM"
        ? (product.colors.find((c) => c.name === namedColor)?.hex ?? pickedHex)
        : null;

  const named = kind === "CUSTOM" ? product.colors.find((c) => c.name === namedColor) : undefined;
  const unitPrice = named?.priceCentavos ?? variant?.priceCentavos ?? null;

  const colorReady =
    !product.hasColorSwatches ||
    kind === "WHITE" ||
    kind === "BLACK" ||
    (kind === "CUSTOM" && (namedColor !== "" || pickedHex !== null || colorCode.trim() !== ""));

  const value: Ctx = {
    product,
    kind,
    setKind,
    namedColor,
    setNamedColor,
    colorCode,
    setColorCode,
    pickedHex,
    setPickedHex,
    quantity,
    setQuantity: (q) => setQuantityRaw(clampQuantity(q)),
    variant,
    unitPrice,
    tint,
    colorReady,
  };
  return <ConfiguratorContext value={value}>{children}</ConfiguratorContext>;
}

/* ── Left column: product image (tinted with the chosen color) ────────────── */

export function ProductGallery() {
  const { product, kind, tint } = useConfigurator();
  return (
    <div>
      <div className="overflow-hidden rounded-3xl border border-sand-200 bg-white shadow-soft">
        <ProductVisual
          code={product.code}
          name={product.name}
          unit={product.unit}
          imageUrl={product.imageUrl}
          tint={tint}
          rainbow={kind === "CUSTOM" && !tint}
          priority
          className="aspect-square"
        />
      </div>
    </div>
  );
}

/** True when white text/icons read better than dark on this hex. */
function isDark(hex: string): boolean {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return false;
  const n = parseInt(m[1]!, 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (r * 299 + g * 587 + b * 114) / 1000 < 140;
}

/* ── Right column: color choice (picker + code/notes open in a pop-up) ───── */

export function ColorChooser() {
  const { product } = useConfigurator();
  if (!product.hasColorSwatches) return null;
  return <SwatchPicker />;
}

function SwatchPicker() {
  const {
    product,
    kind,
    setKind,
    namedColor,
    setNamedColor,
    colorCode,
    setColorCode,
    pickedHex,
    setPickedHex,
    tint,
  } = useConfigurator();
  const panelId = useId();
  const [pickerOpen, setPickerOpen] = useState(false);
  /** Price for colors not on the list (the Custom Color variant) */
  const customPrice = product.variants.find((v) => v.kind === "CUSTOM")?.priceCentavos ?? null;
  const available = new Set(product.variants.filter((v) => v.isAvailable).map((v) => v.kind));
  const options: { kind: SwatchKind; label: string; style: React.CSSProperties }[] = [
    { kind: "WHITE", label: "White", style: { background: FIXED.WHITE.hex } },
    { kind: "BLACK", label: "Black", style: { background: FIXED.BLACK.hex } },
    {
      kind: "CUSTOM",
      label: "Custom color",
      // Shows the buyer's chosen color once picked; a rainbow until then
      style: {
        background:
          kind === "CUSTOM" && tint
            ? tint
            : "conic-gradient(from 180deg, #e63946, #ff9933, #f4d35e, #2a9d8f, #3a6ea5, #7b2cbf, #e63946)",
      },
    },
  ];
  const selectedLabel =
    kind === "CUSTOM"
      ? namedColor || pickedHex || colorCode.trim() || "Custom — pick a color"
      : kind
        ? FIXED[kind].name
        : null;

  return (
    <div className="rounded-2xl border border-sand-200 bg-white p-5">
      <div className="flex items-baseline justify-between gap-3">
        <p id={`${panelId}-label`} className="text-sm font-semibold text-ink-950">
          Color{" "}
          {selectedLabel ? (
            <span className="font-normal text-ink-700">— {selectedLabel}</span>
          ) : (
            <span className="font-normal text-orange-700">— required</span>
          )}
        </p>
      </div>
      <div
        role="radiogroup"
        aria-labelledby={`${panelId}-label`}
        className="mt-3 flex flex-wrap gap-3"
      >
        {options
          .filter((o) => available.has(o.kind))
          .map((o) => {
            const checked = kind === o.kind;
            return (
              <button
                key={o.kind}
                type="button"
                role="radio"
                aria-checked={checked}
                onClick={() => {
                  setKind(o.kind);
                  // Custom color: open the picker pop-up straight away (and again to change it)
                  if (o.kind === "CUSTOM") setPickerOpen(true);
                }}
                className={cn(
                  "group flex items-center gap-2.5 rounded-full border bg-white py-1.5 pr-4 pl-1.5 text-sm font-medium transition-all",
                  checked
                    ? "border-orange-500 text-ink-950 ring-3 ring-orange-500/25"
                    : "border-sand-300 text-ink-800 hover:border-ink-300",
                )}
              >
                <span
                  className="relative size-8 rounded-full ring-1 ring-black/10 ring-inset"
                  style={o.style}
                  aria-hidden
                >
                  {checked && (
                    <Check
                      className={cn(
                        "absolute inset-0 m-auto size-4",
                        o.kind === "BLACK" || (o.kind === "CUSTOM" && tint && isDark(tint))
                          ? "text-white"
                          : "text-ink-950",
                      )}
                    />
                  )}
                </span>
                {o.label}
              </button>
            );
          })}
      </div>

      {/* The buyer's chosen custom color, shown as a large swatch (the product image is tinted too) */}
      {kind === "CUSTOM" && (namedColor || pickedHex || colorCode.trim()) && (
        <div className="mt-4 flex items-center gap-3 rounded-xl bg-sand-100/70 p-3">
          <span
            aria-hidden
            className="h-12 w-16 shrink-0 rounded-lg ring-1 ring-black/15 ring-inset"
            style={{
              background:
                tint ?? "repeating-linear-gradient(45deg, #e9dfd3 0 6px, #fbf8f3 6px 12px)",
            }}
          />
          <div className="min-w-0 text-sm">
            <p className="font-semibold text-ink-950">Your color</p>
            <p className="truncate text-ink-800">
              {[namedColor || pickedHex, colorCode.trim()].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>
      )}

      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto rounded-2xl bg-white p-6 sm:max-w-md">
          <div className="flex items-center gap-4 pr-6">
            {/* Live demo: the can is tinted with the color as it is picked */}
            <div className="w-24 shrink-0 overflow-hidden rounded-xl border border-sand-200 bg-white">
              <ProductVisual
                code={product.code}
                name={product.name}
                unit={product.unit}
                imageUrl={product.imageUrl}
                tint={tint}
                rainbow={!tint}
                className="aspect-square"
              />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-ink-950">Custom color</DialogTitle>
              <DialogDescription className="mt-1 text-ink-800">
                {product.colors.length > 0
                  ? "Choose one of our colors, or pick any color and add a code. The can shows a preview."
                  : "Pick any color, enter a color code, or both. The can shows a preview."}
              </DialogDescription>
            </div>
          </div>
          {product.colors.length > 0 && (
            <fieldset>
              <legend className="text-xs font-semibold tracking-wide text-ink-800 uppercase">
                Our colors
              </legend>
              <div
                role="radiogroup"
                aria-label="Our colors"
                className="mt-2 grid grid-cols-2 gap-2"
              >
                {product.colors.map((c) => {
                  const on = namedColor === c.name;
                  const price = c.priceCentavos ?? customPrice;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => {
                        setNamedColor(on ? "" : c.name);
                        setPickedHex(null);
                      }}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl border bg-white p-2 text-left transition-colors",
                        on
                          ? "border-orange-500 ring-3 ring-orange-500/25"
                          : "border-sand-300 hover:border-ink-300",
                      )}
                    >
                      <span
                        aria-hidden
                        className="relative size-8 shrink-0 rounded-lg ring-1 ring-black/15 ring-inset"
                        style={{ background: c.hex }}
                      >
                        {on && (
                          <Check
                            className={cn(
                              "absolute inset-0 m-auto size-4",
                              isDark(c.hex) ? "text-white" : "text-ink-950",
                            )}
                          />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-ink-950">
                          {c.name}
                        </span>
                        {price !== null && (
                          <span className="block text-xs text-ink-800 tabular-nums">
                            {formatPHP(price)}
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}
          <div>
            <p className="text-xs font-semibold tracking-wide text-ink-800 uppercase">
              {product.colors.length > 0 ? "Or pick any color" : "Pick a color"}
            </p>
            {product.colors.length > 0 && customPrice !== null && (
              <p className="mt-0.5 text-xs text-ink-800">
                Colors not on the list are {formatPHP(customPrice)} per {product.unit}.
              </p>
            )}
            <div className="mt-2">
              <ColorPicker
                value={pickedHex}
                onChange={(hex) => {
                  setPickedHex(hex);
                  setNamedColor("");
                }}
              />
            </div>
          </div>
          <label className="block">
            <span className="text-xs font-semibold tracking-wide text-ink-800 uppercase">
              Color code or notes
            </span>
            <input
              type="text"
              value={colorCode}
              maxLength={MAX_COLOR_CODE_LENGTH}
              onChange={(e) => setColorCode(e.target.value)}
              placeholder="e.g. RAL 5015, a paint-chip code, or describe it"
              className="mt-1.5 h-10 w-full rounded-lg border border-sand-300 bg-white px-3 text-sm text-ink-950 outline-none placeholder:text-ink-500 focus:border-orange-500 focus:ring-3 focus:ring-orange-500/20"
            />
          </label>
          <p className="flex gap-2 text-xs leading-relaxed text-ink-800">
            <Info className="mt-0.5 size-3.5 shrink-0 text-orange-700" aria-hidden />
            Custom colors are confirmed by our team before production. On-screen colors are
            approximate.
          </p>
          <DialogClose className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-orange-500 font-semibold text-ink-950 transition-colors hover:bg-orange-400 focus-visible:ring-3 focus-visible:ring-orange-500/40 focus-visible:outline-none">
            <Check className="size-4" aria-hidden />
            {namedColor || pickedHex || colorCode.trim() ? "Use this color" : "Done"}
          </DialogClose>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ── Right column: price, quantity, Add to Basket ────────────────────────── */

export function PurchasePanel() {
  const {
    product,
    variant,
    kind,
    namedColor,
    colorCode,
    pickedHex,
    quantity,
    setQuantity,
    tint,
    colorReady,
    unitPrice,
  } = useConfigurator();
  const add = useCart((s) => s.add);
  const setDrawerOpen = useCart((s) => s.setDrawerOpen);

  const prices = [
    ...product.variants.map((v) => v.priceCentavos),
    ...product.colors.map((c) => c.priceCentavos),
  ].filter((p): p is number => p !== null);
  const min = prices.length ? Math.min(...prices) : null;
  const max = prices.length ? Math.max(...prices) : null;
  const price = variant ? unitPrice : null;

  if (product.isQuoteOnly || min === null) {
    return (
      <div className="rounded-2xl border border-sand-200 bg-white p-6">
        <p className="text-sm font-semibold text-ink-950">Price on request</p>
        <p className="mt-1 text-sm text-muted-foreground">
          This product is supplied by quotation. Tell us the quantity and project and we&apos;ll get
          back to you with pricing.
        </p>
        <Link
          href={`/request-quote?product=${product.slug}`}
          className="mt-5 flex h-12 items-center justify-center rounded-full bg-orange-500 font-semibold text-ink-950 transition-colors hover:bg-orange-400"
        >
          Request a Quote
        </Link>
      </div>
    );
  }

  const unavailable = !product.isAvailable || (variant !== null && !variant.isAvailable);
  const canAdd = colorReady && variant !== null && price !== null && !unavailable;

  function handleAdd() {
    if (!canAdd || !variant || price === null) return;
    const isCustom = kind === "CUSTOM";
    const line: NewCartLine = {
      productId: product.id,
      variantId: variant.id,
      slug: product.slug,
      code: product.code,
      name: product.name,
      unit: variant.unit,
      imageUrl: product.imageUrl,
      variantKind: variant.kind,
      variantName: variant.name,
      colorName: !product.hasColorSwatches
        ? null
        : isCustom
          ? namedColor || null
          : kind === "WHITE"
            ? "White"
            : "Black",
      colorHex: tint,
      // Picked hex + any typed code travel together for the team's reference
      customColorCode: isCustom
        ? [colorCode.trim(), !namedColor ? pickedHex : null].filter(Boolean).join(" · ") || null
        : null,
      unitPriceCentavos: price,
    };
    add(line, quantity);
    trackAddToCart({
      id: product.code ?? product.slug,
      name: product.name,
      priceCentavos: price,
      quantity,
    });
    toast.success(`Added ${quantity} × ${product.name} to your basket`);
    setDrawerOpen(true);
  }

  return (
    <div className="rounded-2xl border border-sand-200 bg-white p-6">
      <div className="flex items-baseline gap-2">
        <p className="text-3xl font-extrabold text-ink-950 tabular-nums">
          {price !== null
            ? formatPHP(price)
            : min === max
              ? formatPHP(min)
              : `${formatPHP(min)} – ${formatPHP(max ?? min)}`}
        </p>
        <p className="text-sm text-muted-foreground">per {variant?.unit ?? product.unit}</p>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        VAT inclusive.
        {product.hasColorSwatches && price === null && " Price depends on the color you choose."}
      </p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <QuantityStepper value={quantity} onChange={setQuantity} label={product.name} size="lg" />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!canAdd}
          aria-describedby={!colorReady ? "color-required" : undefined}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-orange-500 px-6 font-semibold text-ink-950 shadow-[0_10px_30px_-12px_rgb(253_102_0/0.8)] transition-colors hover:bg-orange-400 disabled:cursor-not-allowed disabled:bg-sand-200 disabled:text-ink-500 disabled:shadow-none"
        >
          <ShoppingBag className="size-4" aria-hidden />
          Add to Basket
        </button>
      </div>
      {unavailable ? (
        <p className="mt-3 text-sm text-destructive">
          Currently unavailable.{" "}
          <Link href={`/request-quote?product=${product.slug}`} className="underline">
            Request a quote
          </Link>{" "}
          and we&apos;ll tell you when it&apos;s back.
        </p>
      ) : (
        !colorReady && (
          <p id="color-required" className="mt-3 text-sm font-medium text-orange-700">
            {kind === "CUSTOM"
              ? "Pick a color or enter a color code — tap Custom color."
              : "Choose a color above."}
          </p>
        )
      )}
      <p className="mt-5 border-t border-sand-100 pt-4 text-sm text-ink-700">
        Buying for a project?{" "}
        <Link
          href={`/request-quote?product=${product.slug}`}
          className="font-semibold text-teal-700 underline-offset-4 hover:underline"
        >
          Ask for bulk / project pricing
        </Link>
      </p>
    </div>
  );
}

/* ── Coverage calculator (hidden when the product has no coverage rate) ─── */

export function CoverageCalculator() {
  const { product, setQuantity } = useConfigurator();
  const [area, setArea] = useState("");
  const [coats, setCoats] = useState(2);
  const id = useId();
  const rate = product.coverageSqmPerUnit;
  if (!rate) return null;

  const sqm = Number(area);
  const valid = Number.isFinite(sqm) && sqm > 0 && sqm <= 1_000_000;
  const units = valid ? Math.ceil((sqm * coats) / rate) : null;
  const canBuy = !product.isQuoteOnly && product.variants.some((v) => v.priceCentavos !== null);

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="rounded-2xl border border-sand-200 bg-white p-6"
    >
      <h2 id={`${id}-title`} className="flex items-center gap-2 text-base font-bold text-ink-950">
        <Calculator className="size-4 text-orange-700" aria-hidden />
        How much do I need?
      </h2>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-xs font-semibold text-ink-700">Area (sqm)</span>
          <input
            type="number"
            inputMode="decimal"
            min={0}
            step="any"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="e.g. 120"
            className="mt-1 h-10 w-full rounded-lg border border-sand-300 bg-white px-3 text-sm outline-none focus:border-orange-500 focus:ring-3 focus:ring-orange-500/20"
          />
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-ink-700">Coats</span>
          <select
            value={coats}
            onChange={(e) => setCoats(Number(e.target.value))}
            className="mt-1 h-10 w-full rounded-lg border border-sand-300 bg-white px-3 text-sm outline-none focus:border-orange-500"
          >
            {[1, 2, 3].map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? "coat" : "coats"}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sand-100/70 px-4 py-3">
        <p className="text-sm text-ink-800" aria-live="polite">
          {units !== null ? (
            <>
              You need about{" "}
              <strong className="text-lg text-ink-950">
                {units} {product.unit}
              </strong>
            </>
          ) : (
            "Enter your area to estimate"
          )}
        </p>
        {units !== null && canBuy && (
          <button
            type="button"
            onClick={() => setQuantity(units)}
            className="text-sm font-semibold text-teal-700 underline-offset-4 hover:underline"
          >
            Use this quantity
          </button>
        )}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        Estimate based on the data-sheet rate of about {rate} sqm per {product.unit} per coat on a
        smooth, primed surface. Rough or porous surfaces need more. Our team can confirm during a
        free site inspection.
      </p>
    </section>
  );
}
