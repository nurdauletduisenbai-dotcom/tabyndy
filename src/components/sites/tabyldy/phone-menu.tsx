"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "./lib/use-media-query";
import { SnowflakeIcon } from "./snowflake-icon";

const EASE = [0.16, 1, 0.3, 1] as const;
const CLOSED = "inset(0 0 100% 0)";
const OPEN = "inset(0 0 0% 0)";

const sections: { href: string; label: string; snowflake?: boolean }[] = [
  { href: "/podarki", label: "Подарки" },
  { href: "/podarki/sertifikat?variant=35", label: "Сертификаты", snowflake: true },
  { href: "/podbor", label: "Подобрать подарок" },
  { href: "/brelki", label: "Брелоки" },
  { href: "/pazly", label: "3D-пазлы" },
  { href: "/kompaniyam", label: "B2B, компаниям" },
  { href: "/na-zakaz", label: "На заказ" },
];

const more = [
  { href: "/beg", label: "Карта забега" },
  { href: "/upakovka", label: "Упаковка" },
  { href: "/dostavka", label: "Сроки и доставка" },
  { href: "/o-nas", label: "О мастерской" },
  { href: "/blog", label: "Блог" },
];

/** Phones only: a button in the header that opens the list of sections right below it. */
export function PhoneMenu() {
  const pathname = usePathname();
  const isPhone = useMediaQuery("(max-width: 767px)");
  const still = !!useReducedMotion();
  const panelId = useId();
  const button = useRef<HTMLButtonElement>(null);
  /** The page the menu was opened on, so that leaving the page closes it. */
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const open = isPhone && openedOn === pathname;
  const close = () => setOpenedOn(null);

  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpenedOn(null);
      button.current?.focus({ preventScroll: true });
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      root.style.overflow = overflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const current = (href: string) => (href.split("?")[0] === pathname ? "page" : undefined);
  const hidden = still ? { opacity: 0 } : { clipPath: CLOSED };
  const shown = still ? { opacity: 1 } : { clipPath: OPEN };

  return (
    <div
      className="md:hidden"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        className="-mr-2 flex min-h-11 items-center gap-2.5 px-2 text-[0.9375rem] font-medium"
        onClick={() => setOpenedOn(open ? null : pathname)}
      >
        Меню
        <span aria-hidden className="grid w-5 gap-[5px]">
          <span
            className={cn(
              "h-0.5 rounded-full bg-current transition-transform duration-300 motion-reduce:transition-none",
              open && "translate-y-[3.5px] rotate-45",
            )}
          />
          <span
            className={cn(
              "h-0.5 rounded-full bg-current transition-transform duration-300 motion-reduce:transition-none",
              open && "-translate-y-[3.5px] -rotate-45",
            )}
          />
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <div className="absolute inset-x-0 top-full">
            <motion.div
              aria-hidden
              className="absolute inset-x-0 top-0 h-dvh bg-ink/40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={close}
            />
            <motion.nav
              id={panelId}
              aria-label="Все разделы"
              className="relative max-h-[calc(100dvh-var(--header-h)-var(--ny,0px))] overflow-y-auto overscroll-contain border-t border-line bg-paper"
              initial={hidden}
              animate={shown}
              exit={hidden}
              transition={{ duration: still ? 0.15 : 0.36, ease: EASE }}
            >
              <div className="wrap pt-2 pb-6">
                <ul>
                  {sections.map(({ href, label, snowflake }) => (
                    <li key={href} className="border-b border-line">
                      <Link
                        href={href}
                        aria-current={current(href)}
                        className="flex min-h-[52px] items-center text-[1.125rem] font-semibold aria-[current=page]:text-route-text"
                        onClick={close}
                      >
                        {snowflake && <SnowflakeIcon />}
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
                <ul className="grid grid-cols-2 gap-x-6 pt-3 text-[0.9375rem] text-ink-2">
                  {more.map(({ href, label }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        aria-current={current(href)}
                        className="flex min-h-11 items-center aria-[current=page]:text-route-text"
                        onClick={close}
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.nav>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
