import Image from "next/image";
import Link from "next/link";
import { BottomBar } from "../bottom-bar";
import { WHATSAPP } from "../lib/links";
import { RouteRule } from "../route-rule";

function Intro() {
  return (
    <section className="wrap grid gap-12 pb-16 pt-12 md:grid-cols-12 md:gap-6 md:pb-24 md:pt-20">
      <div className="md:col-span-7">
        <h1 className="t-1">
          <span className="block">Хобби</span>
          <span className="accent">стало работой.</span>
        </h1>
        <p className="lead mt-6">Мы команда друзей из Астаны. Придумываем вещи и сами их печатаем.</p>
        <p className="mt-10 max-w-[48ch] text-[1.0625rem] leading-[1.55]">
          Вы приносите фото, трек с вершины или идею на словах. Мы придумываем форму, показываем превью,
          печатаем, собираем и упаковываем.
        </p>
        <p className="mt-4 max-w-[48ch] text-[1.0625rem] leading-[1.55]">
          Больше всего любим задачи, за которые никто не берётся. Отдела продаж у нас нет: ваше сообщение
          сразу попадает в мастерскую.
        </p>
        <p className="mt-6 font-semibold">Ермурат и друзья</p>
      </div>
      <div className="grid grid-cols-2 items-start gap-4 md:col-span-5">
        <figure className="grid gap-3">
          <div className="relative aspect-[4/5] overflow-hidden rounded-tile bg-plaster">
            <Image
              src="/sites/tabyldy/img/gift/pack_wrap.jpg"
              alt="Двое упаковывают готовую карту в крафтовую бумагу"
              fill
              priority
              sizes="(min-width: 768px) 21vw, 50vw"
              className="object-cover"
            />
          </div>
          <figcaption className="micro">Упаковываем вместе.</figcaption>
        </figure>
        <figure className="grid gap-3 pt-10 md:pt-16">
          <div className="relative aspect-[4/5] overflow-hidden rounded-tile bg-plaster">
            <Image
              src="/sites/tabyldy/img/gift/pack_done.jpg"
              alt="Готовая упаковка: крафт, оранжевая лента, чёрные уголки. Имя на ленте скрыто"
              fill
              priority
              sizes="(min-width: 768px) 21vw, 50vw"
              className="object-cover"
            />
          </div>
          <figcaption className="micro">Готово к отправке.</figcaption>
        </figure>
      </div>
    </section>
  );
}

const services = [
  {
    title: "Один подарок.",
    text: "Гора, забег, фигурка по фото. С именем и датой.",
    href: "/podarki",
    label: "Смотреть подарки",
  },
  {
    title: "Тираж для компании.",
    text: "От 10 штук до тысяч. С логотипом и именем на каждой.",
    href: "/kompaniyam",
    label: "Страница для компаний",
  },
  {
    title: "Вещь, которой нет.",
    text: "Деталь, макет или странная идея. Хватит фото или пары слов.",
    href: "/na-zakaz",
    label: "Рассказать идею",
  },
];

function Services() {
  return (
    <section className="section bg-plaster" aria-labelledby="dir-h">
      <div className="wrap grid gap-10">
        <h2 id="dir-h" className="t-2">
          За что берёмся.
        </h2>
        <ul className="grid gap-9 md:grid-cols-3 md:gap-6">
          {services.map(({ title, text, href, label }) => (
            <li key={title} className="grid content-start gap-2">
              <h3 className="t-3">{title}</h3>
              <p className="max-w-[34ch] text-ink-2">{text}</p>
              <Link href={href} className="link w-fit">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const materials = [
  {
    number: "01",
    title: "Печать",
    text: "Bambu Lab, слой 0,2 мм. Рельефы из матового PLA, брелоки из PETG.",
  },
  {
    number: "02",
    title: "Основания",
    text: "Дуб или натуральный камень. Рамки глубокие, со стеклом или лёгким акрилом: зависит от варианта.",
  },
  {
    number: "03",
    title: "Данные",
    text: "Высоты из открытых карт рельефа, улицы из OpenStreetMap, маршрут из вашего GPX.",
  },
  {
    number: "04",
    title: "Слои",
    text: "Слои видно. Рельеф и должен быть рельефом. На фото мы их не прячем.",
  },
];

function Making() {
  return (
    <section className="section" aria-labelledby="mat-h">
      <div className="wrap grid gap-10">
        <h2 id="mat-h" className="t-2">
          Из чего и как.
        </h2>
        <ul className="grid gap-8 md:grid-cols-4 md:gap-6">
          {materials.map(({ number, title, text }) => (
            <li key={number} className="grid content-start gap-2">
              <span className="micro num">{number}</span>
              <h3 className="t-4">{title}</h3>
              <p className="small max-w-[30ch]">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const wideExamples = [
  {
    href: "/podarki/relief-trassy-s-medalyu",
    src: "/sites/tabyldy/img/route/wall_almaty_marathon.jpg",
    alt: "Рельеф трассы с именем и временем",
    label: "№ 001",
  },
  {
    href: "/podarki/brelok-gora",
    src: "/sites/tabyldy/img/brelki/gora.jpg",
    alt: "Гора-кликер",
    label: "№ 005",
  },
];

const smallExamples = [
  {
    href: "/podarki/figurka-po-foto",
    src: "/sites/tabyldy/img/gen/figure_desk.jpg",
    alt: "Фигурка по фото, 10\u00a0см",
    label: "№ 008",
  },
  {
    href: "/podarki/relief-vershiny",
    src: "/sites/tabyldy/img/gen/shelf_statuette.jpg",
    alt: "Рельеф горы с вашим треком",
    label: "№ 010",
  },
  {
    href: "/podarki/kamennaya-vershina",
    src: "/sites/tabyldy/img/gift/stone_clean.jpg",
    alt: "Каменная вершина с вашим треком",
    label: "№ 016",
  },
];

function Examples() {
  return (
    <section className="section pt-0 md:pt-0" aria-labelledby="wall-h">
      <div className="wrap grid gap-10">
        <div className="grid gap-2">
          <h2 id="wall-h" className="t-2">
            Так это выглядит.
          </h2>
          <p className="small">Примеры из каталога. Это не выполненные заказы.</p>
        </div>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 md:gap-x-6">
          {wideExamples.map(({ href, src, alt, label }) => (
            <li key={href}>
              <Link href={href} className="group grid gap-3">
                <div className="relative aspect-[4/5] overflow-hidden rounded-tile bg-plaster">
                  <Image
                    src={src}
                    alt={alt}
                    fill
                    sizes="(min-width: 768px) 33vw, 50vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="micro num flex-none">{label}</span>
                  <span className="text-[0.9375rem] font-medium leading-snug">{alt}</span>
                </div>
              </Link>
            </li>
          ))}
          <li aria-hidden className="col-span-full my-2 list-none md:my-4 md:hidden">
            <RouteRule />
          </li>
          <li>
            <Link href="/podarki/brelok-yurta" className="group grid gap-3">
              <div className="relative aspect-[4/5] overflow-hidden rounded-tile bg-plaster">
                <Image
                  src="/sites/tabyldy/img/brelki/yurta.jpg"
                  alt="Юрта-кликер"
                  fill
                  sizes="(min-width: 768px) 33vw, 50vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex items-baseline gap-3">
                <span className="micro num flex-none">№ 006</span>
                <span className="text-[0.9375rem] font-medium leading-snug">Юрта-кликер</span>
              </div>
            </Link>
          </li>
          <li aria-hidden className="col-span-full my-2 list-none md:my-4 hidden md:block">
            <RouteRule />
          </li>
          {smallExamples.map(({ href, src, alt, label }) => (
            <li key={href}>
              <Link href={href} className="group grid gap-3">
                <div className="relative aspect-[4/5] overflow-hidden rounded-tile bg-plaster">
                  <Image
                    src={src}
                    alt={alt}
                    fill
                    sizes="(min-width: 768px) 33vw, 50vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="micro num flex-none">{label}</span>
                  <span className="text-[0.9375rem] font-medium leading-snug">{alt}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const promises = ["Превью до печати.", "Печатаем после вашего «да».", "Брак перепечатаем или вернём деньги."];

function Promises() {
  return (
    <section className="section bg-plaster" aria-labelledby="pr-h">
      <div className="wrap grid gap-10">
        <h2 id="pr-h" className="t-2">
          Три обещания.
        </h2>
        <ul className="grid gap-4 md:grid-cols-3 md:gap-6">
          {promises.map((text) => (
            <li key={text} className="t-3 max-w-[14ch]">
              {text}
            </li>
          ))}
        </ul>
        <div>
          <a className="btn" href={WHATSAPP} target="_blank" rel="noreferrer">
            Написать в WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}

export function AboutPage() {
  return (
    <main className="flex-1">
      <Intro />
      <Services />
      <Making />
      <Examples />
      <Promises />
      <BottomBar href="/podbor" label="Подобрать подарок" />
    </main>
  );
}
