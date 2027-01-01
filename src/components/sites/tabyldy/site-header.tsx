"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { HeaderLogo } from "./header-logo";
import { PhoneMenu } from "./phone-menu";
import { SnowflakeIcon } from "./snowflake-icon";

const items: { href: string; label: string; title?: string; snowflake?: boolean }[] = [
  { href: "/podarki", label: "Подарки" },
  { href: "/podarki/sertifikat?variant=35", label: "Сертификаты", snowflake: true },
  { href: "/podbor", label: "Подобрать" },
  { href: "/brelki", label: "Брелоки" },
  { href: "/pazly", label: "Пазлы", title: "3D-пазлы" },
  { href: "/kompaniyam", label: "B2B", title: "Компаниям" },
  { href: "/na-zakaz", label: "На заказ" },
];

/** Pages that open with a grey block; the header continues it. */
const GREY = new Set(["/", "/beg", "/podarok-begunu", "/na-zakaz", "/kompaniyam", "/pazly"]);

const FOLD_BELOW = 90;
const UNFOLD_ABOVE = 30;

/** Stays in view on every page; the logo folds to its piece once the page is scrolled. Phones get a menu button. */
export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () =>
      setScrolled((was) => window.scrollY > (was ? UNFOLD_ABOVE : FOLD_BELOW));
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-30 transition-shadow duration-300 has-[[aria-expanded=true]]:z-45",
        GREY.has(pathname) ? "bg-plaster" : "bg-paper",
        scrolled && "shadow-[0_1px_0_var(--line)]",
      )}
    >
      <div className="wrap flex h-(--header-h) items-center justify-between gap-2 sm:gap-6">
        <HeaderLogo folded={scrolled} />
        <nav aria-label="Основное" className="max-md:hidden">
          <ul className="-mr-1.5 flex items-center gap-4 text-[0.9375rem] font-medium whitespace-nowrap max-lg:gap-0">
            {items.map(({ href, label, title, snowflake }) => (
              <li key={href}>
                <Link href={href}
                  title={title}
                  className="link-nav inline-flex min-h-11 min-w-11 items-center justify-center px-1.5 after:right-1.5 after:bottom-[5px] after:left-1.5"
                >
                  {snowflake && <SnowflakeIcon />}
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <PhoneMenu />
      </div>
    </header>
  );
}
