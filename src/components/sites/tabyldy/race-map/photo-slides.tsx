"use client";

import { useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const INTERVAL_MS = 4000;

export interface Slide {
  src: string;
  alt: string;
  caption: string;
  /** Which part of the photo stays in view when it is cropped. */
  position?: string;
}

/** Photos that fade into one another; a dot picks one and restarts the clock. */
export function PhotoSlides({ slides }: { slides: Slide[] }) {
  const still = useReducedMotion();
  const [current, setCurrent] = useState(0);
  const [picks, setPicks] = useState(0);

  useEffect(() => {
    if (still) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") setCurrent((index) => (index + 1) % slides.length);
    }, INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [still, slides.length, picks]);

  return (
    <figure className="m-0 grid gap-2">
      <div className="relative aspect-[4/3] overflow-hidden rounded-tile bg-plaster shadow-stage md:aspect-[4/5]">
        {slides.map(({ src, alt, position }, index) => {
          const isShown = index === current;
          return (
            <Image
              key={src}
              src={src}
              alt={alt}
              fill
              priority={index === 0}
              sizes="(min-width: 768px) 42vw, 100vw"
              aria-hidden={!isShown}
              className={cn(
                "object-cover",
                position,
                // The new photo fades in on top; the old one goes only after that.
                isShown
                  ? "z-1 opacity-100 [transition:opacity_var(--d-scene)_var(--ease-draw)]"
                  : "z-0 opacity-0 [transition:opacity_0s_linear_var(--d-scene)]",
              )}
            />
          );
        })}
      </div>
      <div className="flex items-start justify-between gap-4">
        <figcaption className="micro grid">
          {slides.map(({ src, caption }, index) => (
            <span
              key={src}
              aria-hidden={index !== current}
              className={cn(
                "col-start-1 row-start-1 [transition:opacity_var(--d-base)]",
                index === current ? "opacity-100" : "opacity-0",
              )}
            >
              {caption}
            </span>
          ))}
        </figcaption>
        <div className="-my-3 -mr-2 flex shrink-0" role="group" aria-label="Фото">
          {slides.map(({ src }, index) => (
            <button
              key={src}
              type="button"
              aria-label={`Фото ${index + 1} из ${slides.length}`}
              aria-current={index === current}
              className="grid h-11 w-6 cursor-pointer place-items-center border-0 bg-transparent p-0"
              onClick={() => {
                setCurrent(index);
                setPicks((count) => count + 1);
              }}
            >
              <span
                className={cn(
                  "block h-[7px] w-[7px] rounded-full [transition:background-color_var(--d-base)]",
                  index === current ? "bg-route" : "bg-line",
                )}
              />
            </button>
          ))}
        </div>
      </div>
    </figure>
  );
}
