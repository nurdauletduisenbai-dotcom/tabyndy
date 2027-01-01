"use client";

import { type PointerEvent, useEffect, useEffectEvent, useRef, useState } from "react";
import { Words } from "./words";

export interface Slide {
  big: string;
  small: string;
  seconds: number;
}

const LAMP_COLORS = ["#ffc95e", "#ff6a2b", "#6fc3ff", "#63ffc6"];
/** A longer press only pauses the slide. */
const TAP_MS = 350;
/** The left part of the screen that goes back. */
const BACK_ZONE = 0.28;
/** More time to read without the animations. */
const STILL_FACTOR = 1.7;

interface StoryProps {
  slides: Slide[];
  still: boolean;
  onSlide: (index: number) => void;
  onEnd: () => void;
}

/** Slides that change by themselves, by a tap or from the keyboard. */
export function Story({ slides, still, onSlide, onEnd }: StoryProps) {
  const [index, setIndex] = useState(0);
  const slide = slides[index];
  const lamp = useRef<HTMLSpanElement>(null);
  const isPaused = useRef(false);
  const pressedAt = useRef(0);

  const go = (step: number) => {
    if (index + step >= slides.length) onEnd();
    else setIndex(Math.max(index + step, 0));
  };
  const goNext = useEffectEvent(() => go(1));
  const announce = useEffectEvent(onSlide);
  useEffect(() => announce(index), [index]);

  const duration = slide.seconds * 1000 * (still ? STILL_FACTOR : 1);
  useEffect(() => {
    isPaused.current = false;
    let passed = 0;
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      if (!isPaused.current) passed += Math.min(now - last, 1000);
      last = now;
      lamp.current?.style.setProperty("--p", String(Math.min(passed / duration, 1)));
      if (passed >= duration) return goNext();
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [index, duration]);

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.target instanceof Element && event.target.closest("button")) return;
    if (event.key === "ArrowLeft") go(-1);
    else if (["ArrowRight", " ", "Enter"].includes(event.key)) go(1);
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    isPaused.current = false;
    const isButton = (event.target as Element).closest("button");
    if (isButton || performance.now() - pressedAt.current > TAP_MS) return;
    const { left, width } = event.currentTarget.getBoundingClientRect();
    go(event.clientX - left < BACK_ZONE * width ? -1 : 1);
  };

  return (
    <div
      className="dar-story"
      onPointerDown={() => {
        pressedAt.current = performance.now();
        isPaused.current = true;
      }}
      onPointerCancel={() => {
        isPaused.current = false;
      }}
      onPointerUp={onPointerUp}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="dar-lamps" aria-hidden>
        {slides.map(({ big }, i) => (
          <span
            key={`${big}${i === index}`}
            ref={i === index ? lamp : undefined}
            style={{ "--p": i < index ? 1 : 0, "--c": LAMP_COLORS[i % LAMP_COLORS.length] } as React.CSSProperties}
          />
        ))}
      </div>
      <div key={index} className="dar-hit" aria-live="polite">
        <Words text={slide.big} />
        <p className="dar-small" style={{ animationDelay: "1400ms" }}>
          {slide.small}
        </p>
      </div>
      <button type="button" className="sr-only" onClick={() => go(1)}>
        Дальше
      </button>
    </div>
  );
}
