import Image from "next/image";
import Link from "next/link";
import { ClearAnswers } from "./clear-answers";
import { PHONE, WHATSAPP } from "./lib/links";

const facts = ["Превью до печати", "Перепечатаем при браке", "Делаем в Алматы", "Оплата Kaspi"];

const columns = [
  {
    title: "Подарки",
    links: [
      { href: "/podarki", label: "Все подарки" },
      { href: "/podbor", label: "Подобрать подарок" },
      { href: "/brelki", label: "Брелоки" },
      { href: "/beg", label: "Карта забега" },
      { href: "/podarok-begunu", label: "Подарок бегуну" },
      { href: "/podarki/sertifikat", label: "Подарочный сертификат" },
    ],
  },
  {
    title: "На заказ",
    links: [
      { href: "/na-zakaz", label: "Своя идея" },
      { href: "/kompaniyam", label: "B2B, компаниям" },
      { href: "/upakovka", label: "Упаковка" },
      { href: "/nabory", label: "Наборы из кубиков, скоро" },
      { href: "/lampy", label: "Лампы, скоро" },
    ],
  },
  {
    title: "Мастерская",
    links: [
      { href: "/o-nas", label: "О мастерской" },
      { href: "/dostavka", label: "Сроки и доставка" },
      { href: "/blog", label: "Блог" },
      { href: "/usloviya", label: "Условия заказа" },
      { href: "/privacy", label: "Политика данных" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-paper">
      <div className="wrap grid gap-10 py-12 md:py-16">
        <ul className="facts">
          {facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
        <div className="grid gap-10 md:grid-cols-12 md:gap-6">
          <div className="grid content-start justify-items-start gap-4 md:col-span-4">
            <a href={PHONE.href} className="t-3 num w-fit">
              {PHONE.label}
            </a>
            <p className="small">пн–сб 10:00–19:00, отвечаем в WhatsApp</p>
            <a href={WHATSAPP} className="btn btn-2 md:max-lg:px-4" target="_blank" rel="noreferrer">
              Написать в WhatsApp
            </a>
          </div>
          <nav
            aria-label="Все страницы"
            className="grid grid-cols-2 content-start gap-x-6 gap-y-8 md:col-span-8 md:grid-cols-3"
          >
            {columns.map(({ title, links }) => (
              <div key={title} className="grid content-start gap-3">
                <h2 className="micro font-medium">{title}</h2>
                <ul className="grid gap-2.5 text-[0.9375rem]">
                  {links.map(({ href, label }) => (
                    <li key={href}>
                      <Link href={href} className="link-nav">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="micro flex flex-wrap items-center gap-x-6 gap-y-2">
          <span>Имя хранится в вашем браузере и уходит к нам только с заявкой.</span>
          <ClearAnswers />
        </div>
        <div className="flex items-end justify-between gap-6 border-t border-line pt-6">
          <Image
            src="/sites/tabyldy/brand/wordmark-descriptor.svg"
            alt="табылды · нашлось · подарки для одного человека"
            width={191}
            height={40}
            unoptimized
            className="h-10 w-auto"
          />
          <span className="micro">Алматы</span>
        </div>
      </div>
    </footer>
  );
}
