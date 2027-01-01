"use client";

import Image from "next/image";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface Slide {
  src: string;
  /** The caption; also the alternative text when `alt` is missing. */
  text: string;
  alt?: string;
  /** Which part of a wide photo to keep in view, in percent from the left. */
  focusX?: number;
}

const ARROW =
  "absolute top-1/2 z-[2] hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-paper text-ink transition-opacity disabled:pointer-events-none disabled:opacity-0 md:grid";

interface ArrowProps {
  label: string;
  path: string;
  className: string;
  disabled: boolean;
  onClick: () => void;
}

function Arrow({ label, path, className, disabled, onClick }: ArrowProps) {
  return (
    <button
      type="button"
      className={cn(ARROW, className)}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 18 18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        aria-hidden
      >
        <path d={path} />
      </svg>
    </button>
  );
}

interface PhotoCarouselProps {
  slides: Slide[];
  corner: ReactNode;
  /** The route line starts at this photo. */
  routeStart?: boolean;
}

export function PhotoCarousel({ slides, corner, routeStart = false }: PhotoCarouselProps) {
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const latest = useRef(0);

  const goTo = (index: number) => {
    const target = Math.max(0, Math.min(slides.length - 1, index));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.current?.scrollTo({
      left: target * track.current.clientWidth,
      behavior: still ? "instant" : "smooth",
    });
  };

  // Keep the same photo in view when the window is resized.
  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const observer = new ResizeObserver(() =>
      element.scrollTo({ left: latest.current * element.clientWidth, behavior: "instant" }),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div role="group" aria-roledescription="карусель" aria-label="Фото">
      <div data-route-start={routeStart || undefined} className="tile-ph select-none">
        <span className="tile-no">{corner}</span>
        <span
          className="num absolute top-3 right-3 z-[2] rounded-full bg-ink/75 px-2.5 py-1 text-[0.8125rem] text-paper"
          aria-hidden
        >
          {current + 1}/{slides.length}
        </span>
        <div
          ref={track}
          tabIndex={0}
          aria-label="Листайте фото"
          className="flex h-full snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto overscroll-x-contain [&::-webkit-scrollbar]:hidden"
          onScroll={({ currentTarget }) => {
            latest.current = Math.round(currentTarget.scrollLeft / currentTarget.clientWidth);
            setCurrent(latest.current);
          }}
          onKeyDown={(event) => {
            if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
            event.preventDefault();
            goTo(current + (event.key === "ArrowRight" ? 1 : -1));
          }}
        >
          {slides.map(({ src, alt, text, focusX = 50 }, index) => (
            <div key={src} className="relative h-full w-full flex-none snap-center snap-always">
              <Image
                src={src}
                alt={alt ?? text}
                fill
                priority={index === 0}
                draggable={false}
                sizes="(min-width: 1024px) 56vw, (min-width: 768px) 50vw, 100vw"
                className="object-cover"
                style={{ objectPosition: `${focusX}% 50%` }}
              />
            </div>
          ))}
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[1] rounded-[inherit] border border-line"
        />
        <Arrow
          label="Предыдущее фото"
          path="M11.5 3.5 6 9l5.5 5.5"
          className="left-4"
          disabled={current === 0}
          onClick={() => goTo(current - 1)}
        />
        <Arrow
          label="Следующее фото"
          path="M6.5 3.5 12 9l-5.5 5.5"
          className="right-4"
          disabled={current === slides.length - 1}
          onClick={() => goTo(current + 1)}
        />
      </div>
      <div className="mt-1 flex justify-center">
        {slides.map(({ src, alt, text }, index) => (
          <button
            key={src}
            type="button"
            aria-label={`Фото ${index + 1} из ${slides.length}: ${alt ?? text}`}
            aria-current={current === index || undefined}
            onClick={() => goTo(index)}
            className="grid h-8 w-6 place-items-center"
          >
            <span
              className={cn(
                "block h-2 w-2 rounded-full transition-colors",
                current === index ? "bg-route" : "bg-ink/25",
              )}
            />
          </button>
        ))}
      </div>
      <p className="micro m-0 text-center">{slides[current]?.text}</p>
    </div>
  );
}
