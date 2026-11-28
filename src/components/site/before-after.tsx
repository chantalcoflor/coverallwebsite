"use client";

import { ChevronsLeftRight } from "lucide-react";
import Image from "next/image";
import { useId, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * Before / after photo comparison. Drag the divider (or use the arrow keys — it's a native
 * range input underneath) to reveal the "after" photo.
 */
export function BeforeAfter({
  before,
  after,
  className,
  priority,
  sizes = "(min-width: 1024px) 45vw, 100vw",
}: {
  before: { src: string; alt: string };
  after: { src: string; alt: string };
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const [pos, setPos] = useState(50);
  const id = useId();

  return (
    <div className={cn("group relative overflow-hidden select-none", className)}>
      {/* "after" fills the frame; "before" sits on top, clipped to the left of the divider */}
      <Image
        src={after.src}
        alt={after.alt}
        fill
        priority={priority}
        sizes={sizes}
        className="object-cover"
      />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <Image
          src={before.src}
          alt={before.alt}
          fill
          priority={priority}
          sizes={sizes}
          className="object-cover"
        />
      </div>

      <span className="pointer-events-none absolute bottom-4 left-4 rounded-full bg-ink-950/80 px-3 py-1 text-xs font-bold tracking-wide text-white uppercase">
        Before
      </span>
      <span className="pointer-events-none absolute right-4 bottom-4 rounded-full bg-orange-500 px-3 py-1 text-xs font-bold tracking-wide text-ink-950 uppercase">
        After
      </span>

      {/* divider + handle */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white shadow-[0_0_12px_rgb(0_0_0/0.5)]"
        style={{ left: `${pos}%` }}
      >
        <span className="absolute top-1/2 left-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-ink-950 shadow-lift ring-2 ring-orange-500 transition-transform group-active:scale-95">
          <ChevronsLeftRight className="size-5" />
        </span>
      </div>

      <label htmlFor={id} className="sr-only">
        Compare before and after: slide to reveal the finished work
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={1}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0 focus-visible:opacity-0"
        aria-valuetext={`${pos}% before`}
      />
      {/* visible focus ring for keyboard users (the input itself is transparent) */}
      <span className="pointer-events-none absolute inset-0 rounded-[inherit] ring-orange-500 ring-inset group-has-[input:focus-visible]:ring-4" />
    </div>
  );
}
