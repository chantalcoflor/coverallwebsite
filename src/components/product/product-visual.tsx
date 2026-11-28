import Image from "next/image";
import { useId } from "react";

import { cn } from "@/lib/utils";

/**
 * Product artwork. Uses the product photo when one exists (can photos come from the
 * TDS sheets, cut out to transparent WebP), with the selected color as a tinted
 * backdrop; otherwise draws a branded COVERALL can or sack whose paint follows the color.
 */
interface ProductVisualProps {
  code: string | null;
  name: string;
  unit: string;
  imageUrl?: string | null;
  /** Selected color, e.g. "#1F4656". null → brand default / no tint */
  tint?: string | null;
  /** Show the custom-color rainbow band (Custom selected, no color picked yet) */
  rainbow?: boolean;
  className?: string;
  priority?: boolean;
  sizes?: string;
}

const DEFAULT_PAINT = "#fd6600";

function isSack(unit: string) {
  return /bag|sack|kg/i.test(unit);
}

export function ProductVisual({
  code,
  name,
  unit,
  imageUrl,
  tint,
  rainbow,
  className,
  priority,
  sizes = "(min-width: 1024px) 40vw, 100vw",
}: ProductVisualProps) {
  if (imageUrl) {
    // Photos are transparent can cut-outs: the selected color tints the backdrop
    // (a "paint glow" behind the can) and a chip, so the label stays legible.
    const rainbowBg =
      "conic-gradient(from 200deg at 50% 60%, #e63946, #ff9933, #f4d35e, #2a9d8f, #3a6ea5, #7b2cbf, #e63946)";
    return (
      <div
        className={cn(
          "relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_50%_40%,#ffffff_0%,#f4f4f2_75%)]",
          className,
        )}
      >
        {(tint || rainbow) && (
          <div
            aria-hidden
            className="absolute inset-0 -z-10 transition-[background] duration-500"
            style={{
              background: rainbow
                ? rainbowBg
                : `radial-gradient(ellipse at 50% 50%, color-mix(in srgb, ${tint} 78%, #ffffff) 0%, color-mix(in srgb, ${tint} 55%, #fbf8f4) 45%, color-mix(in srgb, ${tint} 28%, #f4ede4) 90%)`,
              opacity: rainbow ? 0.35 : 1,
            }}
          />
        )}
        <Image
          src={imageUrl}
          alt={name}
          fill
          sizes={sizes}
          priority={priority}
          className="object-contain p-[8%]"
        />
        {tint && (
          // Paint sample card: the exact chosen color, unblended, like a color chip
          <span
            aria-hidden
            className="absolute right-[4%] bottom-[4%] w-[24%] rounded-[12%] bg-white p-[1.5%] shadow-soft"
          >
            <span
              className="block aspect-[4/3] rounded-[10%] ring-1 ring-black/10 ring-inset"
              style={{ background: tint }}
            />
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_35%,#ffffff_0%,#f4f4f2_70%)]",
        className,
      )}
    >
      {isSack(unit) ? (
        <SackArt code={code} name={name} tint={tint ?? null} />
      ) : (
        <CanArt code={code} name={name} tint={tint ?? null} rainbow={Boolean(rainbow)} />
      )}
    </div>
  );
}

function shortCode(code: string | null) {
  return code ? code.replace(/^C-/, "") : "";
}

function CanArt({
  code,
  name,
  tint,
  rainbow,
}: {
  code: string | null;
  name: string;
  tint: string | null;
  rainbow: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const paint = tint ?? DEFAULT_PAINT;
  const label = shortCode(code);
  return (
    <svg
      viewBox="0 0 240 260"
      role="img"
      aria-label={`${name}${tint ? " — selected color preview" : ""}`}
      className="h-[78%] w-auto drop-shadow-[0_24px_24px_rgb(12_30_40/0.18)]"
    >
      <defs>
        <linearGradient id={`metal-${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#c9ced2" />
          <stop offset="0.18" stopColor="#f6f7f8" />
          <stop offset="0.45" stopColor="#dfe3e6" />
          <stop offset="0.8" stopColor="#b8bfc4" />
          <stop offset="1" stopColor="#9aa3a9" />
        </linearGradient>
        <linearGradient id={`shade-${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.28" />
          <stop offset="0.25" stopColor="#000" stopOpacity="0" />
          <stop offset="0.75" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id={`rainbow-${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#e63946" />
          <stop offset="0.2" stopColor="#ff9933" />
          <stop offset="0.4" stopColor="#f4d35e" />
          <stop offset="0.6" stopColor="#2a9d8f" />
          <stop offset="0.8" stopColor="#3a6ea5" />
          <stop offset="1" stopColor="#7b2cbf" />
        </linearGradient>
        <clipPath id={`body-${id}`}>
          <path d="M40 58 h160 v164 a80 18 0 0 1 -160 0 z" />
        </clipPath>
      </defs>

      {/* body */}
      <path d="M40 58 h160 v164 a80 18 0 0 1 -160 0 z" fill={`url(#metal-${id})`} />
      <g clipPath={`url(#body-${id})`}>
        {/* ink label */}
        <rect x="40" y="88" width="160" height="112" fill="#0c1e28" />
        {/* paint-color band */}
        <rect
          x="40"
          y="176"
          width="160"
          height="24"
          fill={rainbow ? `url(#rainbow-${id})` : paint}
          className="transition-[fill] duration-300"
        />
        <rect x="40" y="86" width="160" height="3" fill="#fd6600" />
        {/* paint drip */}
        <path
          d="M150 58 v22 a7 7 0 0 0 14 0 v-10 a5 5 0 0 1 10 0 v4 a4 4 0 0 0 8 0 v-16 z"
          fill={rainbow ? `url(#rainbow-${id})` : paint}
          className="transition-[fill] duration-300"
        />
        <rect x="40" y="40" width="160" height="200" fill={`url(#shade-${id})`} />
      </g>
      {/* rim + lid */}
      <ellipse cx="120" cy="58" rx="80" ry="18" fill="#aeb6bb" />
      <ellipse cx="120" cy="56" rx="74" ry="15" fill="#e7eaec" />
      <ellipse
        cx="120"
        cy="56"
        rx="62"
        ry="11"
        fill={rainbow ? `url(#rainbow-${id})` : paint}
        className="transition-[fill] duration-300"
      />
      <ellipse cx="104" cy="53" rx="22" ry="3" fill="#fff" opacity="0.35" />
      {/* handle */}
      <path d="M44 66 q76 -70 152 0" fill="none" stroke="#8d969c" strokeWidth="3" />

      {/* label text */}
      <text
        x="120"
        y="118"
        textAnchor="middle"
        fill="#fd6600"
        style={{ font: "800 19px var(--font-jakarta), sans-serif", letterSpacing: "0.12em" }}
      >
        COVERALL
      </text>
      {label && (
        <text
          x="120"
          y="148"
          textAnchor="middle"
          fill="#ffffff"
          style={{ font: "700 24px var(--font-jakarta), sans-serif" }}
          textLength={label.length > 8 ? 140 : undefined}
          lengthAdjust="spacingAndGlyphs"
        >
          {label}
        </text>
      )}
      <text
        x="120"
        y={label ? 166 : 150}
        textAnchor="middle"
        fill="#c3d1d8"
        style={{ font: "500 9.5px var(--font-jakarta), sans-serif", letterSpacing: "0.06em" }}
      >
        {(name.length > 30 ? `${name.slice(0, 28)}…` : name).toUpperCase()}
      </text>
    </svg>
  );
}

function SackArt({ code, name, tint }: { code: string | null; name: string; tint: string | null }) {
  const id = useId().replace(/:/g, "");
  const label = shortCode(code);
  return (
    <svg
      viewBox="0 0 240 260"
      role="img"
      aria-label={name}
      className="h-[78%] w-auto drop-shadow-[0_24px_24px_rgb(12_30_40/0.18)]"
    >
      <defs>
        <linearGradient id={`paper-${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#d8cbbb" />
          <stop offset="0.3" stopColor="#f4ede4" />
          <stop offset="0.7" stopColor="#e9dfd3" />
          <stop offset="1" stopColor="#c8b9a6" />
        </linearGradient>
      </defs>
      <path
        d="M52 30 q68 -12 136 0 l10 196 q-78 16 -156 0 z"
        fill={`url(#paper-${id})`}
        stroke="#b9a891"
        strokeWidth="1.5"
      />
      <path d="M52 30 q68 -12 136 0 l1 14 q-69 -10 -138 0 z" fill="#b9a891" />
      <rect x="62" y="84" width="116" height="104" rx="6" fill="#0c1e28" />
      <rect x="62" y="170" width="116" height="18" fill={tint ?? DEFAULT_PAINT} />
      <text
        x="120"
        y="112"
        textAnchor="middle"
        fill="#fd6600"
        style={{ font: "800 16px var(--font-jakarta), sans-serif", letterSpacing: "0.12em" }}
      >
        COVERALL
      </text>
      {label && (
        <text
          x="120"
          y="140"
          textAnchor="middle"
          fill="#fff"
          style={{ font: "700 20px var(--font-jakarta), sans-serif" }}
          textLength={label.length > 7 ? 104 : undefined}
          lengthAdjust="spacingAndGlyphs"
        >
          {label}
        </text>
      )}
      <text
        x="120"
        y={label ? 158 : 140}
        textAnchor="middle"
        fill="#c3d1d8"
        style={{ font: "500 8.5px var(--font-jakarta), sans-serif", letterSpacing: "0.06em" }}
      >
        {(name.length > 24 ? `${name.slice(0, 22)}…` : name).toUpperCase()}
      </text>
    </svg>
  );
}
