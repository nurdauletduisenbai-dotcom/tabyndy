import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BottomBar } from "../bottom-bar";
import { batchLabels, batchPrice, staffGifts } from "../companies/company-data";
import { DeadlineRows } from "../companies/deadline-rows";
import { NextDeadline } from "../companies/next-deadline";
import { QuoteForm } from "../companies/quote-form";
import { Studio } from "../companies/studio/studio";
import pages from "../data/page-metadata.json";
import { priceText } from "../data/prices";
import { formatPrice } from "../data/products";
import { serviceData } from "../data/structured-data";
import { Faq } from "../faq";
import { JsonLd } from "../json-ld";
import { WHATSAPP, whatsappWith } from "../lib/links";
import { PriceOf } from "../live-prices";
import { RouteRule } from "../route-rule";

function Intro() {
  return (
    <section className="bg-plaster pb-14 pt-6 md:pb-20 md:pt-8" aria-labelledby="b2b-h">
      <div className="wrap grid gap-3 md:gap-4">
        <div className="grid gap-x-6 gap-y-4 md:grid-cols-12 md:items-end">
          <h1 id="b2b-h" className="t-1 m-0 max-md:!text-[min(10.2vw,3.5rem)] md:col-span-7">
            <span className="accent max-md:block">B2B.</span> <span className="block">Любая идея.</span>{" "}
            <span className="block">Любым тиражом.</span>
          </h1>
          <div className="grid justify-items-start gap-5 md:col-span-5 md:pl-6">
            <p className="lead m-0">
              Фигурка директора, степлер с логотипом, макет завода. Вы придумываете, мы печатаем. От 10 штук
              до тысяч, в Астане.
            </p>
            <a
              className="link font-semibold max-md:hidden"
              href={whatsappWith(
                "Здравствуйте! Пишу со страницы для компаний. Хочу обсудить заказ. Нам нужно: ",
              )}
              target="_blank"
              rel="noreferrer"
            >
              Обсудить в WhatsApp
            </a>
          </div>
        </div>
        <Studio />
      </div>
    </section>
  );
}

const examples: { isWide?: boolean; src: string; alt: string; content: ReactNode }[] = [
  {
    isWide: true,
    src: "/sites/tabyldy/img/b2b/brelki.webp",
    alt: "Ряды брелоков с логотипом, на каждом своё имя",
    content: (
      <>
        <h3 className="t-4 m-0">Подарки сотрудникам</h3>
        <p className="m-0 max-w-[44ch] text-ink-2">
          У каждого своё имя. От <PriceOf id="company.birka.100" /> за штуку.{" "}
        </p>
        <a href="#ceny" className="link w-fit">
          Цены
        </a>
      </>
    ),
  },
  {
    src: "/sites/tabyldy/img/b2b/figurki.webp",
    alt: "Фигурки сотрудников в футболках с логотипом, на подставках имена",
    content: (
      <>
        <h3 className="t-4 m-0">Фигурки команды</h3>
        <p className="m-0 max-w-[44ch] text-ink-2">
          Директор, отдел или весь офис. По фото, с именем на подставке.{" "}
        </p>
      </>
    ),
  },
  {
    src: "/sites/tabyldy/img/b2b/nagrady.webp",
    alt: "Награды с логотипом и именами",
    content: (
      <>
        <h3 className="t-4 m-0">Награды и таблички</h3>
        <p className="m-0 max-w-[44ch] text-ink-2">
          Сотрудник года, финалисты турнира, логотип на ресепшен. От 10&nbsp;штук, от{" "}
          <PriceOf id="priz-imennoj.batch" /> за штуку.{" "}
        </p>
      </>
    ),
  },
  {
    src: "/sites/tabyldy/img/b2b/korobki.webp",
    alt: "Коробки с объёмным логотипом на крышке",
    content: (
      <>
        <h3 className="t-4 m-0">Упаковка</h3>
        <p className="m-0 max-w-[44ch] text-ink-2">Коробка по размеру товара, логотип на крышке. </p>
        <Link href="/upakovka" className="link w-fit">
          Об упаковке
        </Link>
      </>
    ),
  },
  {
    src: "/sites/tabyldy/img/b2b/detali.webp",
    alt: "Серия корпусов прибора с логотипом",
    content: (
      <>
        <h3 className="t-4 m-0">Детали и серии</h3>
        <p className="m-0 max-w-[44ch] text-ink-2">
          Корпуса, держатели, крепления, запчасти. По файлу, образцу или фото.{" "}
        </p>
        <Link href="/na-zakaz?idea=detal#brief" className="link w-fit">
          Описать деталь
        </Link>
      </>
    ),
  },
  {
    isWide: true,
    src: "/sites/tabyldy/img/gift/stone_clean.jpg",
    alt: "Белая гора с красной тропой на серой каменной плите",
    content: (
      <>
        <h3 className="t-4 m-0">Подарок партнёру или руководителю</h3>
        <p className="m-0 max-w-[44ch] text-ink-2">
          Гора, на которую поднимался этот человек. На плите из натурального камня, от{" "}
          <PriceOf id="kamennaya-vershina.normal" />.{" "}
          <span className="micro">Фото обработано.</span>
        </p>
        <Link href="/podarki/kamennaya-vershina" className="link w-fit">
          Собрать гору
        </Link>
      </>
    ),
  },
];

function Examples() {
  return (
    <section className="section" aria-labelledby="works-h">
      <div className="wrap grid gap-10">
        <h2 id="works-h" className="t-2 m-0 max-w-[18ch]">
          Это только примеры.
        </h2>
        <p className="lead m-0 -mt-5 max-w-[52ch]">
          Можно и то, чего здесь нет. Опишите вещь словами, пришлите фото, рисунок или файл.
        </p>
        <ul className="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-9 p-0 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4">
          {examples.map(({ isWide, src, alt, content }) => (
            <li key={src} className={cn(isWide && "col-span-2")}>
              <article className="grid gap-4">
                <div
                  className={cn(
                    "relative overflow-hidden rounded-tile bg-plaster sm:aspect-auto sm:h-[clamp(260px,30vw,380px)]",
                    isWide ? "aspect-[4/3]" : "aspect-[4/5]",
                  )}
                >
                  <Image
                    src={src}
                    alt={alt}
                    fill
                    sizes={isWide ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
                    className="object-cover"
                  />
                </div>
                <div className="grid gap-2">{content}</div>
              </article>
            </li>
          ))}
        </ul>
        <p className="m-0 max-w-[60ch] text-ink-2">
          Проводите забег? Медали и тайлы с рельефом трассы: от{" "}
          <PriceOf id="finisherskie-tajly" /> за штуку, партия от 50&nbsp;штук.{" "}
          <Link href="/podarki/finisherskie-tajly" className="link">
            Медали для забегов
          </Link>
        </p>
        <p className="micro m-0">Картинки с логотипом «т.» это превью, а не фото выполненных заказов.</p>
      </div>
    </section>
  );
}

function Prices() {
  return (
    <section id="ceny" className="section border-t border-line" aria-labelledby="price-h">
      <div className="wrap grid gap-10">
        <div className="grid gap-3">
          <h2 id="price-h" className="t-2 m-0">
            Сколько стоят подарки сотрудникам.
          </h2>
          <p className="m-0 max-w-[56ch] text-ink-2">
            Три готовые вещи с ценой за штуку, имя уже внутри. Всё остальное делаем с нуля под вас и считаем
            отдельно, бесплатно.
          </p>
        </div>
        <ul className="m-0 grid list-none gap-x-6 gap-y-12 p-0 md:grid-cols-3">
          {staffGifts.map(({ id, image, alt, name, text, prices }) => (
            <li key={id}>
              <article className="grid grid-cols-[112px_1fr] gap-x-5 gap-y-4 md:grid-cols-1">
                <div className="relative aspect-square overflow-hidden rounded-tile bg-plaster md:aspect-[4/3]">
                  <Image
                    src={image}
                    alt={alt}
                    fill
                    sizes="(min-width: 768px) 33vw, 112px"
                    className="object-cover"
                  />
                </div>
                <div className="grid content-start gap-2">
                  <h3 className="t-4 m-0">{name}</h3>
                  <p className="small m-0">{text}</p>
                </div>
                <dl className="col-span-full m-0 grid text-[0.9375rem]">
                  {batchLabels.map((label, index) => (
                    <div
                      key={label}
                      className="flex items-baseline justify-between gap-4 border-t border-line py-2 last:border-b"
                    >
                      <dt className="text-ink-2">{label}</dt>
                      <dd className="num m-0">{formatPrice({ price: prices[index] })}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            </li>
          ))}
        </ul>
        <p className="m-0 max-w-[60ch] text-ink-2">
          На картинках превью. Чем больше партия, тем дешевле каждая штука.
        </p>
      </div>
    </section>
  );
}

function Quote() {
  return (
    <section id="zayavka" className="section border-t border-line" aria-labelledby="form-h">
      <div className="wrap grid gap-10">
        <div className="grid max-w-[60ch] gap-3">
          <h2 id="form-h" className="t-1 m-0">
            <span className="accent">Посчитаем</span> ваш заказ.
          </h2>
          <p className="m-0 text-ink-2">
            Отметьте, что нужно. Сообщение соберётся само, останется отправить.
          </p>
        </div>
        <QuoteForm />
      </div>
    </section>
  );
}

const steps = [
  { title: "Напишите задачу.", text: "Повод, количество, дата. Логотип в любом формате." },
  { title: "Получите цену и дату.", text: "Вместе с грубым макетом. Бесплатно." },
  { title: "Утвердите макет.", text: "Правим, пока не скажете «да»." },
  { title: "Проверьте первую штуку.", text: "Пришлём фото образца или отдадим в руки в Астане." },
  { title: "Заберите тираж.", text: "Именные вещи упакуем по одной, чтобы раздать без путаницы." },
];

const terms = [
  { title: "10–30 шт", text: "3–4 рабочих дня после вашего «да» на макет." },
  { title: "до 100 шт", text: "5–7 рабочих дней после вашего «да» на макет." },
  { title: "Сотни и тысячи", text: "Точную дату назовём до начала работы." },
];

function Steps() {
  return (
    <section className="section bg-plaster" aria-labelledby="steps-h">
      <div className="wrap grid gap-10">
        <h2 id="steps-h" className="t-2 m-0">
          От идеи до коробки.
        </h2>
        <div className="grid gap-6">
          <RouteRule className="hidden lg:block" />
          <ol className="m-0 grid list-none gap-8 p-0 md:grid-cols-3 md:gap-x-6 md:gap-y-10 lg:grid-cols-5">
            {steps.map(({ title, text }) => (
              <li key={title} className="grid content-start gap-2">
                <h3 className="t-3 m-0">{title}</h3>
                <p className="small m-0 max-w-[32ch]">{text}</p>
              </li>
            ))}
          </ol>
        </div>
        <dl className="m-0 grid gap-x-6 md:grid-cols-3">
          {terms.map(({ title, text }) => (
            <div key={title} className="grid content-start gap-1 border-t border-ink/20 py-4">
              <dt className="font-semibold">{title}</dt>
              <dd className="m-0 max-w-[34ch] text-ink-2">{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

const advantages = [
  {
    title: "Каждая штука своя.",
    text: "Имя, отдел, номер, должность. По вашему списку из Excel, Google Sheets или сообщения.",
  },
  {
    title: "Без пресс-формы.",
    text: "За литейную форму платить не нужно. Правка меняет файл, а не оснастку.",
  },
  {
    title: "Сначала первая штука.",
    text: "Напечатаем образец и пришлём фото. Тираж запускаем после вашего «да».",
  },
  { title: "Повторим, когда скажете.", text: "Пришли новые сотрудники? Напишите, сделаем такие же." },
];

const options = [
  { className: "us", title: "Magic Puzzle" },
  { title: "Сувенир из каталога" },
  { title: "Литьё в форму" },
];

const comparison = [
  {
    title: "Форма",
    ours: "Любая, под вашу идею",
    catalogue: "Готовая вещь, на ней ваш логотип",
    moulding: "Любая, но сначала делают форму",
  },
  {
    title: "Имя на каждой",
    ours: "Да, по вашему списку",
    catalogue: "Обычно один макет на весь тираж",
    moulding: "Нет, все одинаковые",
  },
  { title: "Минимум", ours: "10 штук", catalogue: "Чаще 30–100 штук", moulding: "Обычно от сотен штук" },
  {
    title: "Правка",
    ours: "Меняем файл",
    catalogue: "Новый макет нанесения",
    moulding: "Новая форма или доработка старой",
  },
];

function Advantages() {
  return (
    <section className="section" aria-labelledby="why-h">
      <div className="wrap grid gap-14 md:gap-20">
        <div className="grid gap-10 md:grid-cols-12 md:gap-6">
          <div className="grid content-start gap-5 md:col-span-5 lg:col-span-4">
            <h2 id="why-h" className="t-2 m-0">
              Почему с&nbsp;нами проще.
            </h2>
            <p className="m-0 max-w-[40ch] text-ink-2">
              Мы друзья, у которых хобби стало работой. Отдела продаж у нас нет: ваша задача сразу попадает в
              мастерскую.{" "}
              <Link href="/o-nas" className="link text-ink">
                О&nbsp;нас
              </Link>
            </p>
            <figure className="m-0 grid gap-2">
              <div className="relative aspect-[4/3] overflow-hidden rounded-tile bg-plaster">
                <Image
                  src="/sites/tabyldy/img/gift/pack_wrap.jpg"
                  alt="Двое упаковывают готовую карту в крафтовую бумагу"
                  fill
                  sizes="(min-width: 768px) 34vw, 100vw"
                  className="object-cover"
                />
              </div>
              <figcaption className="micro">Упаковываем вместе.</figcaption>
            </figure>
          </div>
          <dl className="m-0 grid content-start gap-x-10 gap-y-9 sm:grid-cols-2 md:col-span-7 lg:col-span-7 lg:col-start-6">
            {advantages.map(({ title, text }) => (
              <div key={title} className="grid content-start gap-2">
                <dt className="t-3">{title}</dt>
                <dd className="m-0 max-w-[36ch] text-ink-2">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="grid gap-6">
          <h3 className="t-3 m-0">Чем отличается от каталога и литья.</h3>
          <table className="b2b-vs">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sr-only">Что сравниваем</span>
                </th>
                {options.map(({ className, title }) => (
                  <th key={title} scope="col" className={className}>
                    {title}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparison.map(({ title, ours, catalogue, moulding }) => (
                <tr key={title}>
                  <th scope="row">{title}</th>
                  <td data-l="Magic Puzzle" className="us">
                    {ours}
                  </td>
                  <td data-l="Сувенир из каталога">{catalogue}</td>
                  <td data-l="Литьё в форму">{moulding}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

const deliveries = [
  { title: "Самовывоз, Астана", text: "0 ₸. Адрес и время договорим в WhatsApp." },
  {
    title: "Курьер по Астане",
    get text() {
      return `От ${priceText("delivery.courier")}, в день готовности или на следующий.`;
    },
  },
  {
    title: "По Казахстану",
    get text() {
      return `Почтой от ${priceText("delivery.post")}, 3–4 дня. Большую партию посчитаем отдельно.`;
    },
  },
  {
    title: "Если что-то не так",
    text: "Перепечатаем бесплатно или вернём деньги, если брак или сломалось в доставке.",
  },
];

function Questions() {
  return (
    <section className="section bg-plaster" aria-labelledby="faq-h">
      <div className="wrap grid gap-8 md:grid-cols-[4fr_8fr] md:gap-[clamp(2rem,6vw,6rem)]">
        <div className="grid content-start gap-4">
          <h2 id="faq-h" className="t-2 m-0">
            Вопросы компаний.
          </h2>
          <p className="m-0 text-ink-2">
            Другой вопрос? Напишите в{" "}
            <a className="link" href={WHATSAPP} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
            .
          </p>
        </div>
        <Faq
          forSearch
          items={[
            {
              question: "Что вы делаете для бизнеса (B2B)?",
              answer:
                "Почти всё, что можно напечатать на 3D-принтере: корпоративные подарки, фигурки сотрудников, мерч с логотипом, награды, макеты зданий, упаковку, корпуса и детали. Печатаем в Астане.",
            },
            {
              question: "А если нашей идеи нет в примерах?",
              answer:
                "Тем интереснее. Опишите её словами, пришлите фото или рисунок. Скажем, как это сделать, и покажем макет до печати.",
            },
            {
              question: "Сделаете фигурки наших сотрудников?",
              answer:
                "Да, по фотографиям. У каждого своё лицо, одежда и имя на подставке. Нужны снимки и согласие самих людей.",
            },
            {
              question: "Какой тираж можно?",
              answer:
                "От 10 штук, верхней границы нет. Одну вещь, например подарок руководителю, тоже сделаем. Цену и дату назовём до начала работы.",
            },
            {
              question: "Можно с нашим логотипом и цветами?",
              answer:
                "Да. Лучше SVG или PDF, подойдёт и PNG. Подберём самый близкий пластик к фирменному цвету и покажем на макете.",
            },
            {
              question: "У нас вообще нет идеи. Поможете?",
              answer:
                "Да, это наша любимая часть. Скажите повод, сколько людей и бюджет на человека. Предложим варианты.",
            },
            {
              question: "Сколько ждать?",
              answer:
                "10–30 штук за 3–4 рабочих дня, до 100 штук за 5–7 рабочих дней после утверждения макета. Для сотен и тысяч дату считаем отдельно.",
            },
          ]}
        />
      </div>
      <div className="wrap mt-14 grid gap-12 md:mt-20 md:grid-cols-3 md:gap-8">
        <div className="grid content-start gap-5">
          <h2 className="t-3 m-0">К праздникам</h2>
          <DeadlineRows />
        </div>
        <div className="grid content-start gap-5">
          <h2 className="t-3 m-0">Оплата и документы</h2>
          <p className="m-0 max-w-[40ch] text-ink-2">
            Скажите, заказ от компании или от частного лица. Условия оплаты и документы согласуем до начала
            работы.
          </p>
        </div>
        <div className="grid content-start gap-5">
          <h2 className="t-3 m-0">Доставка</h2>
          <dl className="m-0 grid">
            {deliveries.map(({ title, text }) => (
              <div key={title} className="grid gap-1 border-t border-line py-3 last:border-b">
                <dt className="font-semibold">{title}</dt>
                <dd className="m-0 text-ink-2">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

const LARGE_BATCH = 100;

const service = () =>
  serviceData({
    name: "B2B: корпоративные подарки и 3D-печать для компаний",
    type: "Корпоративные подарки, мерч с логотипом, награды, упаковка и мелкосерийная 3D-печать",
    description: pages["/kompaniyam"].description,
    path: "/kompaniyam",
    crumb: "B2B, компаниям",
    offers: {
      name: "Именные вещи для сотрудников",
      items: staffGifts.map(({ name, text, image, prices }) => ({
        name,
        description: text,
        image,
        price: batchPrice(prices, LARGE_BATCH),
        from: LARGE_BATCH,
      })),
    },
  });

export function CompaniesPage() {
  return (
    <main className="flex-1">
      <JsonLd data={service()} />
      <Intro />
      <NextDeadline />
      <Examples />
      <Prices />
      <Quote />
      <Steps />
      <Advantages />
      <Questions />
      <BottomBar href="#zayavka" label="Посчитать заказ" />
    </main>
  );
}
