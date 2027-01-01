"use client";

import Link from "next/link";
import { type CSSProperties, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { FlameIcon } from "./flame-icon";

const CARD_WIDTH = 280;
const CARD_HEIGHT = 540;
const EDGE = 12;
const LEAVE_DELAY_MS = 180;

/** Under the badge when it fits, else above it, else beside it. On phones along the bottom. */
function placeCard(badge: DOMRect): CSSProperties {
  const { innerWidth, innerHeight } = window;
  if (innerWidth < 768 || innerHeight < 570) return { left: EDGE, right: EDGE, bottom: EDGE };
  const rightmost = innerWidth - CARD_WIDTH - EDGE;
  const left = Math.min(Math.max(badge.left, EDGE), rightmost);
  if (innerHeight - badge.bottom > CARD_HEIGHT) return { left, width: CARD_WIDTH, top: badge.bottom + 10 };
  if (badge.top > CARD_HEIGHT) return { left, width: CARD_WIDTH, bottom: innerHeight - badge.top + 10 };
  const lowest = Math.max(innerHeight - CARD_HEIGHT - EDGE, EDGE);
  return {
    left:
      badge.left > CARD_WIDTH + 28 ? badge.left - CARD_WIDTH - 14 : Math.min(badge.right + 14, rightmost),
    width: CARD_WIDTH,
    top: Math.min(Math.max(badge.top - CARD_HEIGHT / 2, EDGE), lowest),
  };
}

interface GreetingBadgeProps {
  short?: boolean;
  className?: string;
}

/** Marks gifts that come with a video greeting. Hover or click shows what it is. */
export function GreetingBadge({ short = false, className }: GreetingBadgeProps) {
  const badge = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  /** Opened by a click, so moving the mouse away does not close it. */
  const pinned = useRef(false);
  const byKeyboard = useRef(false);
  const [place, setPlace] = useState<CSSProperties | null>(null);
  const id = useId();
  const isOpen = !!place;

  const show = () => {
    window.clearTimeout(timer.current);
    if (badge.current) setPlace(placeCard(badge.current.getBoundingClientRect()));
  };
  const close = () => {
    pinned.current = false;
    setPlace(null);
  };
  const closeSoon = () => {
    if (pinned.current) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPlace(null), LEAVE_DELAY_MS);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = ({ pointerType, target }: PointerEvent) => {
      const inside = [card, badge].some((ref) => ref.current?.contains(target as Node));
      if (pointerType === "mouse" && !inside) close();
    };
    const onKeyDown = ({ key }: KeyboardEvent) => {
      if (key !== "Escape") return;
      close();
      badge.current?.focus();
    };
    const onScroll = () => {
      if (!card.current?.contains(document.activeElement)) close();
    };
    if (byKeyboard.current) card.current?.querySelector("a")?.focus({ preventScroll: true });
    byKeyboard.current = false;
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll);
    };
  }, [isOpen]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <>
      <button
        ref={badge}
        type="button"
        className={cn("iskra-badge", className)}
        aria-expanded={isOpen}
        aria-controls={isOpen ? id : undefined}
        onPointerEnter={(event) => event.pointerType === "mouse" && show()}
        onPointerLeave={(event) => event.pointerType === "mouse" && closeSoon()}
        onClick={(event) => {
          const withKeyboard = event.detail === 0;
          if (isOpen && (pinned.current || withKeyboard)) return close();
          pinned.current = true;
          byKeyboard.current = withKeyboard;
          show();
        }}
      >
        <FlameIcon />
        {short ? "С поздравлением" : "С интерактивным видеопоздравлением"}
      </button>
      {place &&
        createPortal(
          <>
            <div className="iskra-veil" onClick={close} aria-hidden />
            <div
              ref={card}
              id={id}
              role="group"
              aria-label="Что такое интерактивное видеопоздравление"
              className="iskra-card"
              style={place}
              onPointerEnter={(event) => event.pointerType === "mouse" && window.clearTimeout(timer.current)}
              onPointerLeave={(event) => event.pointerType === "mouse" && closeSoon()}
            >
              <video
                src="/sites/tabyldy/iskra/pokaz.mp4"
                poster="/sites/tabyldy/iskra/pokaz.jpg"
                autoPlay
                muted
                loop
                playsInline
                aria-hidden
              />
              <div className="grid gap-2 p-4">
                <p className="t-4 m-0">Интерактивное видео&shy;поздравление</p>
                <p className="small m-0">
                  Тот, кому дарите, будит свою гору пальцем. Потом музыка, рассказ о ней и ваше видео.
                </p>
                <Link href="/iskra" className="link mt-1 w-fit font-medium text-ink">
                  Посмотреть начало
                </Link>
              </div>
            </div>
          </>,
          document.body,
        )}
    </>
  );
}
