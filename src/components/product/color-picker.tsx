"use client";

import { useRef, useState } from "react";

/**
 * Photoshop-style picker: saturation/brightness square + hue slider + hex field.
 * Keyboard: focus the square and use the arrow keys (Shift = bigger steps).
 */

interface Hsv {
  h: number; // 0–360
  s: number; // 0–1
  v: number; // 0–1
}

export function hsvToHex({ h, s, v }: Hsv): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  const to = (x: number) =>
    Math.round(x * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${to(f(5))}${to(f(3))}${to(f(1))}`.toUpperCase();
}

export function hexToHsv(hex: string): Hsv | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m?.[1]) return null;
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
  }
  return { h: (h * 60 + 360) % 360, s: max ? d / max : 0, v: max };
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));

export function ColorPicker({
  value,
  onChange,
}: {
  /** Current hex, e.g. "#3A6EA5", or null when nothing is picked yet */
  value: string | null;
  onChange: (hex: string) => void;
}) {
  const [hsv, setHsv] = useState<Hsv>(
    () => (value && hexToHsv(value)) || { h: 210, s: 0.6, v: 0.65 },
  );
  const [hexText, setHexText] = useState(value ?? "");
  const squareRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  // Follow outside changes (e.g. a factory color was chosen → picker cleared)
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    if (value === null) setHexText("");
  }

  function commit(next: Hsv) {
    setHsv(next);
    const hex = hsvToHex(next);
    setHexText(hex);
    onChange(hex);
  }

  function fromPointer(e: React.PointerEvent) {
    const el = squareRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    commit({
      h: hsv.h,
      s: clamp((e.clientX - r.left) / r.width),
      v: clamp(1 - (e.clientY - r.top) / r.height),
    });
  }

  function onKey(e: React.KeyboardEvent) {
    const step = e.shiftKey ? 0.1 : 0.02;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, step],
      ArrowDown: [0, -step],
    };
    const mv = moves[e.key];
    if (!mv) return;
    e.preventDefault();
    commit({ h: hsv.h, s: clamp(hsv.s + mv[0]), v: clamp(hsv.v + mv[1]) });
  }

  const current = hsvToHex(hsv);

  return (
    <div className="space-y-3">
      <div
        ref={squareRef}
        role="slider"
        tabIndex={0}
        aria-label="Saturation and brightness"
        aria-valuetext={`Saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`}
        aria-valuenow={Math.round(hsv.s * 100)}
        onKeyDown={onKey}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          fromPointer(e);
        }}
        onPointerMove={(e) => dragging.current && fromPointer(e)}
        onPointerUp={() => (dragging.current = false)}
        className="relative h-40 w-full cursor-crosshair touch-none rounded-xl ring-1 ring-black/10 outline-none focus-visible:ring-3 focus-visible:ring-orange-500/40"
        style={{
          background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), hsl(${hsv.h} 100% 50%)`,
        }}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.35),0_2px_6px_rgb(0_0_0/0.3)]"
          style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: current }}
        />
      </div>

      <input
        type="range"
        min={0}
        max={359}
        value={Math.round(hsv.h)}
        onChange={(e) => commit({ ...hsv, h: Number(e.target.value) })}
        aria-label="Hue"
        className="hue-slider h-3 w-full cursor-pointer appearance-none rounded-full"
        style={{
          background:
            "linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)",
        }}
      />

      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="size-10 shrink-0 rounded-lg ring-1 ring-black/10 ring-inset"
          style={{ background: value ?? "transparent" }}
        />
        <label className="flex-1">
          <span className="sr-only">Hex color code</span>
          <input
            type="text"
            value={hexText}
            placeholder="#3A6EA5"
            maxLength={7}
            spellCheck={false}
            onChange={(e) => {
              const t = e.target.value.toUpperCase();
              setHexText(t);
              const parsed = hexToHsv(t);
              if (parsed && /^#?[0-9A-F]{6}$/.test(t)) {
                setHsv(parsed);
                onChange(t.startsWith("#") ? t : `#${t}`);
              }
            }}
            className="h-10 w-full rounded-lg border border-sand-300 bg-white px-3 font-mono text-sm text-ink-950 uppercase outline-none focus:border-orange-500 focus:ring-3 focus:ring-orange-500/20"
          />
        </label>
      </div>
    </div>
  );
}
