import Link from "next/link";
import type { ReactNode } from "react";
import { signOut } from "@/app/zayavki/actions";
import { Logo } from "../logo";

const sections = [
  { id: "orders", href: "/zayavki", label: "Заявки" },
  { id: "prices", href: "/zayavki/ceny", label: "Цены" },
] as const;

interface OrdersFrameProps {
  current?: (typeof sections)[number]["id"];
  children: ReactNode;
}

/** What the pages behind the password share: the logo, the sections and the way out. */
export function OrdersFrame({ current = "orders", children }: OrdersFrameProps) {
  return (
    <main className="wrap grid flex-1 content-start gap-8 py-8 md:py-12">
      <header className="flex items-center justify-between gap-4">
        <Link href="/" aria-label="На сайт">
          <Logo className="text-[1.125rem]" />
        </Link>
        <nav className="flex gap-5 md:mr-auto md:ml-6" aria-label="Разделы">
          {sections.map(({ id, href, label }) => (
            <Link
              key={id}
              href={href}
              className={id === current ? "font-semibold" : "link"}
              aria-current={id === current ? "page" : undefined}
            >
              {label}
            </Link>
          ))}
        </nav>
        <form action={signOut}>
          <button type="submit" className="link small">
            Выйти
          </button>
        </form>
      </header>
      {children}
    </main>
  );
}
