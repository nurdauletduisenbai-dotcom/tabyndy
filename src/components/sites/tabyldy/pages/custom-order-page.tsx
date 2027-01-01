import Image from "next/image";
import Link from "next/link";
import { BottomBar } from "../bottom-bar";
import { BriefForm } from "../custom-order/brief-form";
import { priceText } from "../data/prices";
import { serviceData } from "../data/structured-data";
import { Faq } from "../faq";
import { JsonLd } from "../json-ld";
import { WHATSAPP } from "../lib/links";
import { Reveal } from "../reveal";
import { RouteRule } from "../route-rule";

function Intro() {
  return (
    <section className="bg-plaster pb-12 pt-6 md:pb-24 md:pt-12">
      <div className="wrap grid gap-x-[clamp(2rem,6vw,6rem)] gap-y-6 md:grid-cols-[6fr_5fr]">
        <h1 className="t-hero m-0 md:self-end">
          <span className="whitespace-nowrap">
            <span className="accent">Ваша</span> идея.
          </span>{" "}
          Настоящей вещью.
        </h1>
        <div className="grid content-start justify-items-start gap-6 md:col-start-1 md:self-start">
          <p className="lead m-0">
            3D-печать на заказ в Астане. Любая идея, любое количество. В ответ бесплатно: грубый макет и цена.
          </p>
          <a className="btn" href="#brief">
            Описать идею
          </a>
          <p className="small m-0">Детальную модель покажем до печати. Делаем сами, в Астане.</p>
        </div>
        <div className="md:col-start-2 md:row-span-2 md:row-start-1 md:self-center">
          <div className="relative aspect-[4/5] overflow-hidden rounded-tile bg-paper shadow-stage">
            <Image
              src="/sites/tabyldy/img/gift/stone_clean.jpg"
              alt="Наша печать: гора из пластика под камень с красной тропой на плите из натурального камня"
              fill
              priority
              sizes="(min-width: 768px) 42vw, 100vw"
              className="object-cover"
            />
          </div>
          <p className="micro mt-3">Пластик под камень на плите из натурального камня.</p>
        </div>
      </div>
    </section>
  );
}

const steps = [
  {
    number: "01",
    title: "Опишите идею.",
    text: "Словами, фото, сколько штук и к какой дате. Чертёж не нужен.",
  },
  { number: "02", title: "Получите макет и цену.", text: "Бесплатно. Грубый макет, цена и срок. До оплаты." },
  {
    number: "03",
    title: "Детальная модель.",
    text: "После предоплаты 50 % через Kaspi. Правим, пока не скажете «да».",
  },
  { number: "04", title: "Мы делаем.", text: "Печатаем, красим, собираем. К дате, о которой договорились." },
  {
    number: "05",
    title: "Заберите.",
    text: "Самовывоз в Астане, курьер или почта по Казахстану. Остаток при получении или перед отправкой почтой.",
  },
];

function Steps() {
  return (
    <section className="section" aria-labelledby="steps-h">
      <div className="wrap grid gap-10">
        <h2 id="steps-h" className="t-2 m-0">
          Как это.
        </h2>
        <div className="grid gap-6">
          <RouteRule className="hidden lg:block" />
          <ol className="m-0 grid list-none gap-8 p-0 md:grid-cols-3 md:gap-x-6 md:gap-y-10 lg:grid-cols-5">
            {steps.map(({ number, title, text }) => (
              <li key={number} className="grid content-start gap-2">
                <span className="num text-ink-2">{number}</span>
                <h3 className="t-3 m-0">{title}</h3>
                <p className="small m-0 max-w-[32ch]">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Brief() {
  return (
    <section id="brief" className="section border-t border-line" aria-labelledby="brief-h">
      <div className="wrap grid gap-10">
        <div className="grid max-w-[60ch] gap-3">
          <h2 id="brief-h" className="t-1 m-0">
            <span className="accent">Расскажите</span> идею.
          </h2>
          <p className="m-0 text-ink-2">
            Идея, количество, срок и фото. Сообщение соберётся само, отправите его в WhatsApp или Telegram.
          </p>
        </div>
        <BriefForm />
      </div>
    </section>
  );
}

const ideas = [
  {
    number: "01",
    title: "Подарок, которого нет ни у кого.",
    text: "По фото, по рисунку ребёнка, по общей шутке.",
  },
  { number: "02", title: "Приз или кубок для команды.", text: "Логотип, надпись, нужное число штук." },
  {
    number: "03",
    title: "Замена сломанной детали.",
    text: "Ручка, заглушка, крышка. Пришлите фото и размеры.",
  },
  {
    number: "04",
    title: "Держатель под ваше устройство.",
    text: "Камера, пульт, роутер. Сделаем по размерам.",
  },
  { number: "05", title: "Штамп для керамики.", text: "Орнамент или логотип, который оставит след в глине." },
  { number: "06", title: "Тираж к событию.", text: "Сувениры гостям, призы, значки. Любое количество." },
];

function Ideas() {
  return (
    <section className="section bg-plaster" aria-labelledby="ideas-h">
      <div className="wrap grid gap-10">
        <div className="grid max-w-[60ch] gap-3">
          <h2 id="ideas-h" className="t-2 m-0">
            С чего начать.
          </h2>
          <p className="m-0 text-ink-2">Несколько идей. Ваша может быть совсем другой.</p>
        </div>
        <ol className="m-0 grid list-none gap-x-6 p-0 md:grid-cols-2">
          {ideas.map(({ number, title, text }) => (
            <li key={number} className="grid grid-cols-[2.5rem_1fr] gap-x-3 border-t border-line py-5">
              <span className="num text-ink-2">{number}</span>
              <div className="grid gap-1">
                <h3 className="t-4 m-0">{title}</h3>
                <p className="small m-0">{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="m-0 text-ink-2">
          Нужен брелок своей формы? Начните с{" "}
          <Link href="/brelki" className="link">
            готовых брелоков
          </Link>
          . Подарки всей команде, с именем на каждом:{" "}
          <Link href="/kompaniyam" className="link">
            компаниям
          </Link>
          .
        </p>
      </div>
    </section>
  );
}

const machine = [
  { title: "Принтер", text: "Bambu Lab A2L." },
  { title: "Размер", text: "До 33 × 32 см в плане одной деталью. Крупнее собираем из частей." },
  { title: "Пластик", text: "PETG и PLA. Гибкий TPU для мягких деталей." },
  { title: "Цвет", text: "До четырёх цветов в одной печати." },
  { title: "Под камень", text: "Матовый пластик в мелкую крапинку." },
  { title: "Роспись", text: "Вручную, акриловыми красками." },
  { title: "Оформление", text: "Рамка под стеклом. Основание из натурального камня." },
];

const refused = [
  "Оружие и его детали.",
  "Копии чужих персонажей и логотипов.",
  "Посуду, которая касается еды.",
  "Детали, от которых зависит чья-то безопасность.",
];

function Abilities() {
  return (
    <section className="section" aria-labelledby="can-h">
      <div className="wrap grid gap-10 md:grid-cols-[4fr_8fr] md:gap-[clamp(2rem,6vw,6rem)]">
        <Reveal className="grid content-start gap-4">
          <h2 id="can-h" className="t-2 m-0">
            Что умеем.
          </h2>
          <p className="m-0 max-w-[36ch] text-ink-2">Печать, а после неё ручная работа.</p>
        </Reveal>
        <div className="grid gap-10">
          <dl className="m-0 grid">
            {machine.map(({ title, text }) => (
              <div
                key={title}
                className="grid gap-1 border-t border-line py-4 last:border-b sm:grid-cols-[10rem_1fr] sm:gap-6"
              >
                <dt className="font-semibold">{title}</dt>
                <dd className="m-0 text-ink-2">{text}</dd>
              </div>
            ))}
          </dl>
          <div className="grid gap-4">
            <h3 className="t-3 m-0">Не берём.</h3>
            <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 sm:gap-x-6">
              {refused.map((text) => (
                <li key={text} className="border-l-2 border-line pl-4 text-ink-2">
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

const brickIdeas = ["Дом или дача.", "Офис или здание компании.", "Логотип объёмом, на подставке."];

function BrickKits() {
  return (
    <section className="section border-t border-line" aria-labelledby="bricks-h">
      <div className="wrap grid gap-8 md:grid-cols-[6fr_5fr] md:items-center md:gap-[clamp(2rem,6vw,6rem)]">
        <div className="grid content-start gap-5">
          <h2 id="bricks-h" className="t-2 m-0">
            Из&nbsp;кубиков. По&nbsp;вашему фото.
          </h2>
          <p className="m-0 max-w-[46ch] text-ink-2">
            Набор для сборки: ваш дом, офис компании или логотип. Первые наборы ещё в работе. Макет и цену
            покажем бесплатно, срок скажем в чате.
          </p>
          <ul className="m-0 grid list-none gap-2 p-0">
            {brickIdeas.map((text) => (
              <li key={text} className="border-l-2 border-line pl-4">
                {text}
              </li>
            ))}
          </ul>
          <p className="m-0 text-ink-2">
            Готовые места Алматы:{" "}
            <Link href="/nabory" className="link">
              наборы из кубиков
            </Link>
            , скоро.
          </p>
          <a className="link w-fit" href="#brief">
            Описать свой набор
          </a>
        </div>
        <figure className="m-0 grid gap-3">
          <div className="relative aspect-[4/5] overflow-hidden rounded-tile bg-plaster">
            <Image
              src="/sites/tabyldy/img/nabory/gostinica-kazakhstan-bolshoj-skoro.jpg"
              alt="Размытый макет набора из кубиков: гостиница «Казахстан»"
              fill
              sizes="(min-width: 768px) 40vw, 100vw"
              className="object-cover"
            />
          </div>
          <figcaption className="micro">Набор «Места Алматы» в работе. Макет размыт до выхода.</figcaption>
        </figure>
      </div>
    </section>
  );
}

function Questions() {
  return (
    <section className="section bg-plaster" aria-labelledby="faq-h">
      <div className="wrap grid gap-8 md:grid-cols-[4fr_8fr] md:gap-[clamp(2rem,6vw,6rem)]">
        <div className="grid content-start gap-4">
          <h2 id="faq-h" className="t-2 m-0">
            Вопросы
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
              question: "Сколько стоит вещь на заказ?",
              answer:
                "Цену называем бесплатно, вместе с грубым макетом. Она зависит от размера, числа штук, цветов и времени на 3D-модель.",
            },
            { question: "Сколько штук можно заказать?", answer: "Любое количество: одну вещь или тираж." },
            {
              question: "Можно набор из кубиков по фото?",
              answer:
                "Первые наборы ещё в работе. Пришлите фото дома, офиса или логотипа: макет и цену покажем бесплатно, срок скажем в чате.",
            },
            {
              question: "Нужен ли чертёж?",
              answer: "Нет. Хватит фото, эскиза от руки и примерных размеров.",
            },
            {
              question: "Как платить?",
              answer:
                "Kaspi. Грубый макет и цена бесплатно. Предоплата 50\u00a0% перед детальной моделью. Остаток при получении или перед отправкой почтой.",
            },
            {
              question: "Какого размера можно сделать?",
              answer: "До 33 × 32 см в плане одной деталью. Крупнее собираем из частей.",
            },
            {
              question: "Что вы не берёте?",
              answer:
                "Оружие и его детали. Копии чужих персонажей и логотипов. Посуду, которая касается еды. Детали, от которых зависит чья-то безопасность.",
            },
            {
              question: "Как забрать?",
              answer:
                `Самовывоз в Астане или курьер по городу от ${priceText("delivery.courier")}. Почтой по Казахстану от ${priceText("delivery.post")}, 3–4\u00a0дня.`,
            },
          ]}
        />
      </div>
    </section>
  );
}

const service = serviceData({
  name: "3D-печать на заказ",
  type: "3D-печать и моделирование по идее заказчика",
  description:
    "Делаем вещь по вашей идее, любое количество: 3D-модель, печать из PETG, PLA и TPU, ручная роспись, рамка под стеклом, основание из натурального камня.",
  path: "/na-zakaz",
  crumb: "Индивидуальный заказ",
});

export function CustomOrderPage() {
  return (
    <main className="flex-1">
      <JsonLd data={service} />
      <Intro />
      <Steps />
      <Brief />
      <Ideas />
      <Abilities />
      <BrickKits />
      <Questions />
      <BottomBar href="#brief" label="Описать идею" />
    </main>
  );
}
