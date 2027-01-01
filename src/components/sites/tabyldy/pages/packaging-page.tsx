import Image from "next/image";
import Link from "next/link";
import { BottomBar } from "../bottom-bar";
import { serviceData } from "../data/structured-data";
import { Faq } from "../faq";
import { JsonLd } from "../json-ld";
import { whatsappWith } from "../lib/links";

function Intro() {
  return (
    <section className="wrap grid gap-8 pb-12 pt-10 md:grid-cols-[5fr_7fr] md:items-center md:gap-[clamp(2rem,5vw,5rem)] md:pb-20 md:pt-16">
      <div className="grid content-start gap-5">
        <Link href="/kompaniyam" className="link-nav small w-fit">
          Компаниям
        </Link>
        <h1 className="t-1 m-0 max-w-[14ch]">
          Упаковка, которую <span className="accent">не&nbsp;выбросят.</span>
        </h1>
        <p className="lead m-0 max-w-[42ch]">
          Коробки под ваш товар или подарок. По размеру, с логотипом. Печатаем в Астане.
        </p>
        <Link className="btn w-fit" href="/na-zakaz?idea=upakovka#brief">
          Описать упаковку
        </Link>
        <p className="small m-0">
          В ответ бесплатно: грубый макет и цена. Или напишите сразу в{" "}
          <a
            className="link"
            href={whatsappWith(
              "Здравствуйте! Нужна упаковка на заказ. Что упаковываем: … Сколько штук: … К какой дате: …",
            )}
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp
          </a>
          .
        </p>
      </div>
      <figure className="m-0 grid gap-3">
        <div className="relative aspect-[8/5] overflow-hidden rounded-tile bg-plaster">
          <Image
            src="/sites/tabyldy/img/upakovka/korobka-vershina-render.jpg"
            alt="Рендер печатной коробки: внутри рельеф горы, на крышке логотип"
            fill
            priority
            sizes="(min-width: 768px) 56vw, 100vw"
            className="object-cover"
          />
        </div>
        <figcaption className="micro">Рендер. Коробка для нашей «Каменной вершины».</figcaption>
      </figure>
    </section>
  );
}

const features = [
  { title: "По размеру", text: "Коробка под вашу вещь. Внутри вкладыш по её форме, чтобы не болталась." },
  { title: "С логотипом", text: "Логотип или надпись объёмом на крышке. Без наклеек." },
  { title: "Любая форма", text: "Не только квадрат. Круг, шестигранник, форма вашего товара." },
];

function Features() {
  return (
    <section className="border-t border-line" aria-label="Что делаем">
      <div className="wrap">
        <ul className="m-0 grid list-none p-0 md:grid-cols-3">
          {features.map(({ title, text }) => (
            <li
              key={title}
              className="grid content-start gap-2 border-b border-line py-8 md:border-b-0 md:border-r md:px-8 md:first:pl-0 md:last:border-r-0"
            >
              <h2 className="t-3 m-0">{title}</h2>
              <p className="m-0 text-ink-2">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const customers = [
  "Магазины и бренды: упаковка для своего товара",
  "Подарочные наборы к празднику",
  "Мерч и сувениры для мероприятий",
  "Ювелирка, свечи, косметика, мелкая электроника",
];

function Audience() {
  return (
    <section className="section bg-plaster" aria-labelledby="for-h">
      <div className="wrap grid gap-6 md:grid-cols-[5fr_7fr] md:gap-[clamp(2rem,6vw,6rem)]">
        <h2 id="for-h" className="t-2 m-0">
          Для кого.
        </h2>
        <ul className="m-0 grid list-none gap-0 p-0">
          {customers.map((text) => (
            <li key={text} className="border-t border-line py-3 last:border-b">
              {text}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function HowToOrder() {
  return (
    <section className="section" aria-labelledby="how-h">
      <div className="wrap grid gap-4 md:grid-cols-[5fr_7fr] md:gap-[clamp(2rem,6vw,6rem)]">
        <h2 id="how-h" className="t-2 m-0">
          Как заказать.
        </h2>
        <div className="grid content-start gap-4">
          <p className="m-0 max-w-[50ch] text-ink-2">
            Пришлите фото вещи и её размеры, логотип и сколько нужно штук. Бесплатно покажем грубый макет и
            цену. Детальную модель делаем после предоплаты.
          </p>
          <Link href="/na-zakaz?idea=upakovka#brief" className="link w-fit">
            Описать упаковку
          </Link>
        </div>
      </div>
    </section>
  );
}

function Questions() {
  return (
    <section className="section border-t border-line" aria-labelledby="faq-h">
      <div className="wrap grid gap-8 md:grid-cols-[4fr_8fr] md:gap-[clamp(2rem,6vw,6rem)]">
        <h2 id="faq-h" className="t-2 m-0">
          Вопросы
        </h2>
        <Faq
          forSearch
          items={[
            {
              question: "Сколько стоит?",
              answer:
                "Зависит от размера и количества. Пришлите вещь или размеры, бесплатно покажем грубый макет и цену.",
            },
            {
              question: "Сколько штук можно?",
              answer: "Любое количество. Если большую партию выгоднее сделать в типографии, так и скажем.",
            },
            {
              question: "Коробка прочная?",
              answer: "Да, она из пластика, а не из картона. Подбираем толщину стенок под вес вещи.",
            },
            {
              question: "Это настоящее фото?",
              answer:
                "Нет, на картинке рендер коробки для нашей «Каменной вершины». Фото покажем, когда будет.",
            },
          ]}
        />
      </div>
    </section>
  );
}

const service = serviceData({
  name: "Упаковка на заказ: печатные коробки",
  type: "3D-печать упаковки",
  path: "/upakovka",
  onlyInAstana: true,
  crumb: "Упаковка на заказ",
  parents: [{ name: "Компаниям", path: "/kompaniyam" }],
});

export function PackagingPage() {
  return (
    <main className="flex-1">
      <JsonLd data={service} />
      <Intro />
      <Features />
      <Audience />
      <HowToOrder />
      <Questions />
      <BottomBar href="/na-zakaz?idea=upakovka#brief" label="Описать упаковку" />
    </main>
  );
}
