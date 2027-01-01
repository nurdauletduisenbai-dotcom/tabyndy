"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { HeaderLogo } from "./header-logo";
import { SnowflakeIcon } from "./snowflake-icon";

const items: { href: string; label: string; title?: string; wideOnly?: boolean; snowflake?: boolean }[] = [
  { href: "/podarki", label: "Подарки" },
  { href: "/podarki/sertifikat?variant=35", label: "Сертификаты", wideOnly: true, snowflake: true },
  { href: "/podbor", label: "Подобрать", wideOnly: true },
  { href: "/brelki", label: "Брелоки", wideOnly: true },
  { href: "/kompaniyam", label: "B2B", title: "Компаниям" },
  { href: "/na-zakaz", label: "На заказ" },
];

/** Pages that open with a grey block; the header continues it. */
const GREY = new Set(["/", "/beg", "/podarok-begunu", "/na-zakaz", "/kompaniyam"]);

/** Stays in view on the home page only, and only there the logo folds up while scrolling. */
export function SiteHeader() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  return (
    <header className={cn(GREY.has(pathname) ? "bg-plaster" : "bg-paper", isHome && "sticky top-0 z-30")}>
      <div className="wrap flex h-16 items-center justify-between gap-2 sm:gap-6">
        {isHome ? (
          <HeaderLogo />
        ) : (
          <Link href="/" aria-label="табылды, на главную" className="-m-2 p-2 md:flex-none">
            <Image
              src="/sites/tabyldy/brand/wordmark.svg"
              alt="табылды"
              width={124}
              height={25}
              unoptimized
              className="h-[22px] w-auto sm:h-[25px]"
            />
          </Link>
        )}
        <nav aria-label="Основное">
          <ul className="-mr-1.5 flex items-center gap-0.5 text-[0.875rem] font-medium whitespace-nowrap sm:gap-4 sm:text-[0.9375rem] md:max-lg:gap-0">
            {items.map(({ href, label, title, wideOnly, snowflake }) => (
              <li key={href} className={cn(wideOnly && "hidden md:block")}>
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
      </div>
    </header>
  );
}
