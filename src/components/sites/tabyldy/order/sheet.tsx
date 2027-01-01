"use client";

import { AnimatePresence, motion, useDragControls, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useId, useRef } from "react";
import { useMediaQuery } from "../lib/use-media-query";

const EASE = [0.16, 1, 0.3, 1] as const;
const CLOSE_DRAG_PX = 120;
const CLOSE_DRAG_SPEED = 600;
const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

/** Tab goes round inside the panel, and comes back in if focus was lost outside it. */
function keepFocusInside(panel: HTMLElement, event: KeyboardEvent) {
  const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) => element.offsetParent !== null,
  );
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  const outside = !panel.contains(active) || active === panel;
  if (event.shiftKey && (outside || active === first)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (outside || active === last)) {
    event.preventDefault();
    first.focus();
  }
}

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Changing it scrolls to the top and moves focus to the title. */
  page: string;
  footer: ReactNode;
  children: ReactNode;
}

/** A modal dialog: a bottom sheet on phones, a centred panel on wider screens. */
export function Sheet({ open, onClose, title, page, footer, children }: SheetProps) {
  const phone = useMediaQuery("(max-width: 767px)");
  const still = !!useReducedMotion();
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const shownPage = useRef(page);
  const close = useRef(onClose);
  const drag = useDragControls();

  useEffect(() => {
    close.current = onClose;
  });

  // Lock the page behind, move focus in, and give it back afterwards.
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    const timer = window.setTimeout(() => {
      const first = panel.current?.querySelector<HTMLElement>("[data-autofocus]") ?? panel.current;
      first?.focus({ preventScroll: true });
    }, 60);
    return () => {
      window.clearTimeout(timer);
      root.style.overflow = overflow;
      if (before instanceof HTMLElement) before.focus({ preventScroll: true });
    };
  }, [open]);

  // Escape and the browser's Back button both close the dialog.
  useEffect(() => {
    if (!open) return;
    let wentBack = false;
    const timer = window.setTimeout(
      () => window.history.pushState({ ...window.history.state, tabyldySheet: titleId }, ""),
      0,
    );
    const onPopState = () => {
      wentBack = true;
      close.current();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close.current();
      if (event.key === "Tab" && panel.current) keepFocusInside(panel.current, event);
    };
    window.addEventListener("popstate", onPopState);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("popstate", onPopState);
      document.removeEventListener("keydown", onKeyDown);
      if (!wentBack && window.history.state?.tabyldySheet === titleId) window.history.back();
    };
  }, [open, titleId]);

  useEffect(() => {
    if (!open || shownPage.current === page) return;
    shownPage.current = page;
    heading.current?.focus({ preventScroll: true });
    body.current?.scrollTo({ top: 0 });
  }, [open, page]);

  let hidden: { opacity?: number; y?: number | string; scale?: number } = { opacity: 0, y: 16, scale: 0.98 };
  if (phone) hidden = { y: "100%" };
  if (still) hidden = { opacity: 0 };
  let shown: typeof hidden = { opacity: 1, y: 0, scale: 1 };
  if (phone) shown = { y: 0 };
  if (still) shown = { opacity: 1 };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
          <motion.div
            className="absolute inset-0 bg-ink/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={onClose}
            aria-hidden
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className="relative flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-[20px] bg-paper shadow-lift outline-none md:h-auto md:max-h-[88vh] md:w-[min(600px,100%)] md:rounded-tile"
            initial={hidden}
            animate={shown}
            exit={hidden}
            transition={{ duration: still ? 0.15 : 0.48, ease: EASE }}
            drag={phone && !still ? "y" : false}
            dragListener={false}
            dragControls={drag}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_, { offset, velocity }) => {
              if (offset.y > CLOSE_DRAG_PX || velocity.y > CLOSE_DRAG_SPEED) onClose();
            }}
          >
            <div
              className="flex flex-none touch-none items-center justify-between gap-4 px-5 pt-2 pb-3 md:px-7 md:pt-6"
              onPointerDown={(event) => phone && drag.start(event)}
            >
              <span
                aria-hidden
                className="absolute top-2 left-1/2 h-1 w-10 -translate-x-1/2 rounded-full bg-line md:hidden"
              />
              <h2 id={titleId} ref={heading} tabIndex={-1} className="t-4 pt-4 outline-none md:pt-0">
                {title}
              </h2>
              <button
                type="button"
                aria-label="Закрыть"
                className="-mr-2 grid size-11 place-items-center rounded-full text-ink-2 hover:text-ink"
                onClick={onClose}
              >
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
                  <path
                    d="M3 3l12 12M15 3L3 15"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
            <div ref={body} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 md:px-7">
              {children}
            </div>
            <div className="flex-none border-t border-line bg-paper px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))] md:px-7 md:py-4">
              {footer}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
