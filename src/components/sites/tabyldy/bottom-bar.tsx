"use client";

import Link from "next/link";
import { type RefObject, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import type { Product } from "./data/products";
import { useOrder } from "./order/order-context";
import { PriceLine } from "./price-line";

function subscribeToFocus(notify: () => void) {
  document.addEventListener("focusin", notify);
  document.addEventListener("focusout", notify);
  return () => {
    document.removeEventListener("focusin", notify);
    document.removeEventListener("focusout", notify);
  };
}

const isTyping = () => !!document.activeElement?.matches("input, textarea, select, [contenteditable]");

/**
 * True while the page itself shows where the bar leads: a button with the same address, or the
 * section it points at. The lowest 15% of the window does not count.
 */
function useTargetOnScreen(href: string | undefined, bar: RefObject<HTMLElement | null>) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!href) return;
    const { href: address, hash, pathname } = new URL(href, window.location.href);
    const targets: Element[] = Array.from(
      document.querySelectorAll<HTMLAnchorElement>("main a.btn[href]"),
    ).filter((link) => link.href === address && !bar.current?.contains(link));
    const section = pathname === window.location.pathname && document.getElementById(hash.slice(1));
    if (section) targets.push(section);

    const shown = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(({ isIntersecting, target }) =>
          isIntersecting ? shown.add(target) : shown.delete(target),
        );
        setVisible(shown.size > 0);
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [href, bar]);
  return visible;
}

const LONG_TERM = 20;
const BUTTON = "btn h-12 flex-none px-4 text-[0.9375rem] min-[400px]:px-5 min-[400px]:text-[1rem]";

interface BottomBarProps {
  label: string;
  /** Leads to a page or a section; without it the button calls `onAction`. */
  href?: string;
  onAction?: () => void;
  /** Hides the bar over a section with a button of its own: "#zakaz". */
  hideOver?: string;
  /** Shows the price and term on the left. */
  product?: Pick<Product, "price" | "priceFrom" | "unit" | "leadDays" | "when">;
  when?: string;
}

/** Phone-only bar with the page's main action. Steps aside for the keyboard and the order dialog. */
export function BottomBar({ label, href, onAction, hideOver, product, when }: BottomBarProps) {
  const bar = useRef<HTMLDivElement>(null);
  const typing = useSyncExternalStore(subscribeToFocus, isTyping, () => false);
  const { isOpen } = useOrder();
  const targetVisible = useTargetOnScreen(href ?? hideOver, bar);
  const hidden = typing || isOpen || targetVisible;
  const oneLine = (when ?? product?.when ?? "").length <= LONG_TERM;

  // On the narrowest phones a long "Заказать с превью" next to a price shrinks to "Заказать".
  const [verb, ...rest] = label.split(" ");
  const canShorten = !!product && verb === "Заказать" && label.length > 17;
  const text = canShorten ? (
    <span>
      {verb}
      <span className="max-[374px]:hidden"> {rest.join(" ")}</span>
    </span>
  ) : (
    label
  );

  return (
    <div
      ref={bar}
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md transition-transform duration-300 ease-out motion-reduce:transition-none md:hidden",
        hidden && "translate-y-[110%]",
      )}
      inert={hidden}
    >
      <div className="flex h-[var(--bar-h)] items-center justify-between gap-3 px-4">
        <div className="min-w-0 text-[0.875rem] leading-tight">
          {product && (
            <PriceLine
              product={product}
              when={when}
              className={cn("[&_.when]:text-[0.8125rem]", oneLine && "whitespace-nowrap")}
            />
          )}
        </div>
        {href ? (
          <Link href={href} className={BUTTON}>
            {text}
          </Link>
        ) : (
          <button type="button" className={BUTTON} onClick={onAction}>
            {text}
          </button>
        )}
      </div>
    </div>
  );
}

/** Room for the bar at the very end of the page, except on pages marked `data-no-bar`. */
export function BottomBarSpacer() {
  return <div aria-hidden className="h-[var(--bar-h)] md:hidden [body:has([data-no-bar])_&]:hidden" />;
}
