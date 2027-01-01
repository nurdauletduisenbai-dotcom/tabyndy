import Link from "next/link";
import { WHATSAPP } from "../lib/links";

const popular = [
  { href: "/podarki/kamennaya-vershina", label: "Гора на камне" },
  { href: "/beg", label: "Карта забега" },
  { href: "/brelki", label: "Брелоки" },
  { href: "/na-zakaz", label: "Вещь по вашей идее" },
  { href: "/kompaniyam", label: "Компаниям" },
  { href: "/dostavka", label: "Сроки и доставка" },
];

function Message() {
  return (
    <div className="wrap grid justify-items-start gap-8">
      <h1 className="t-1 max-w-[12ch]">
        Тут <span className="accent">пусто.</span>
      </h1>
      <p className="lead">Такой страницы нет. Зато есть подарки: подберём или покажем все.</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/podbor" className="btn">
          Подобрать подарок
        </Link>
        <Link href="/podarki" className="btn btn-2">
          Все подарки
        </Link>
      </div>
      <nav aria-label="Разделы сайта" className="mt-4 grid w-full gap-5 border-t border-line pt-8">
        <h2 className="t-4 m-0">Или сразу сюда</h2>
        <ul className="m-0 grid list-none grid-cols-2 gap-x-6 gap-y-4 p-0 md:flex md:flex-wrap md:gap-x-10">
          {popular.map(({ href, label }) => (
            <li key={href}>
              <Link href={href} className="link">
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <p className="small m-0">
          Не нашли нужное? Напишите в{" "}
          <a className="link" href={WHATSAPP} target="_blank" rel="noreferrer">
            WhatsApp
          </a>
          , подскажем.
        </p>
      </nav>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <main className="flex-1 pb-24 pt-14 md:pb-32 md:pt-24">
      <Message />
    </main>
  );
}
