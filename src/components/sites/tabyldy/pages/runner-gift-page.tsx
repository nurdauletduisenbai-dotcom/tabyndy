import Image from "next/image";
import Link from "next/link";
import { BottomBar } from "../bottom-bar";
import { priceText } from "../data/prices";
import { formatPrice, getProduct } from "../data/products";
import { Faq } from "../faq";
import { WHATSAPP, whatsappWith } from "../lib/links";
import { PriceLine } from "../price-line";
import { PhotoSlides } from "../race-map/photo-slides";
import { Reveal } from "../reveal";
import { RouteRule } from "../route-rule";

function Intro() {
  return (
    <section className="bg-plaster pb-12 pt-6 md:pb-24 md:pt-12">
      <div className="wrap grid gap-x-[clamp(2rem,6vw,6rem)] gap-y-6 md:grid-cols-[6fr_5fr]">
        <h1 className="t-hero m-0 md:self-end" style={{ fontSize: "clamp(2.875rem, 7vw, 6.25rem)" }}>
          Тот&nbsp;самый <span className="accent">забег.</span> На&nbsp;стене.
        </h1>
        <div className="md:col-start-2 md:row-span-2 md:row-start-1 md:self-center">
          <PhotoSlides
            slides={[
              {
                src: "/sites/tabyldy/img/route/wall_city_run.jpg",
                alt: "Карта забега в чёрной раме висит на стене над комодом",
                caption: "Превью. Так карта смотрится на стене.",
                position: "object-[50%_20%] md:object-center",
              },
              {
                src: "/sites/tabyldy/img/gift/city_real.jpg",
                alt: "Наша напечатанная карта забега вблизи: дома и деревья в объёме, красная линия маршрута",
                caption: "Настоящая карта вблизи. Венсенский лес, Париж.",
                position: "object-[50%_62%] md:object-center",
              },
              {
                src: "/sites/tabyldy/img/route/real_hong_kong_closeup.jpg",
                alt: "Наша карта Гонконгского марафона в раме: под рельефом название забега, время и темп",
                caption: "Под картой забег, время и темп. Гонконгский марафон.",
                position: "object-[50%_30%] md:object-center",
              },
              {
                src: "/sites/tabyldy/img/gift/pack_done.jpg",
                alt: "Готовая упаковка: крафт, оранжевая лента, чёрные уголки. Имя на ленте скрыто",
                caption: "Приходит упакованной. Можно сразу дарить.",
                position: "object-[50%_55%] md:object-center",
              },
            ]}
          />
        </div>
        <div className="grid content-start justify-items-start gap-6 md:col-start-1 md:self-start">
          <p className="lead m-0">
            Рельефная карта трассы с именем и временем. Выберите забег, остальное найдём сами.
          </p>
          <PriceLine product={getProduct("relief-trassy-s-medalyu")} />
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link className="btn" href="/beg">
              Собрать карту
            </Link>
            <a
              className="link"
              href={whatsappWith("Здравствуйте! Хочу подарить карту забега. Забег: ")}
              target="_blank"
              rel="noreferrer"
            >
              Написать в WhatsApp
            </a>
          </div>
          <p className="small m-0">Превью покажем до оплаты. Делаем в Астане.</p>
        </div>
      </div>
    </section>
  );
}

const mapStyles = [
  {
    delay: 0,
    src: "/sites/tabyldy/img/route/real_hong_kong_closeup.jpg",
    alt: "Наша напечатанная карта Гонконгского марафона в чёрной раме: белый рельеф, голубая вода, красная трасса",
    title: "Рельеф",
    size: "40 × 50 см, в раме под стеклом",
    description: "Горы, холмы и вода. Видно каждый подъём трассы.",
    get price() {
      return priceText("relief-trassy-s-medalyu.topo");
    },
    href: "/beg?style=topo",
    ariaLabel: "Собрать такую: Рельеф",
    label: "Собрать такую",
    caption: "На фото: Гонконгский марафон",
  },
  {
    delay: 0.06,
    src: "/sites/tabyldy/img/gift/city_real.jpg",
    alt: "Наша напечатанная карта забега в Венсенском лесу: дома и деревья в объёме, красная линия маршрута",
    title: "Полный город",
    size: "40 × 50 см, в раме под стеклом",
    description: "Каждый дом, парк и улица в объёме.",
    get price() {
      return priceText("relief-trassy-s-medalyu.city");
    },
    href: "/beg?style=city",
    ariaLabel: "Собрать такую: Полный город",
    label: "Собрать такую",
    caption: "На фото: забег в Венсенском лесу, Париж",
  },
  {
    delay: 0.12,
    src: "/sites/tabyldy/img/gift/stone_clean.jpg",
    alt: "Наша напечатанная вершина: Большой Алматинский пик с красной тропой на плите из натурального камня",
    title: "Каменная вершина",
    size: "12 × 12 см, на плите из натурального камня",
    description: "Гора с красной тропой. Для трейла и походов.",
    get price() {
      return formatPrice(getProduct("kamennaya-vershina"));
    },
    href: "/podarki/kamennaya-vershina",
    ariaLabel: "Выбрать гору: Каменная вершина",
    label: "Выбрать гору",
    caption: "На фото: Большой Алматинский пик",
  },
];

function Styles() {
  return (
    <section className="section" aria-labelledby="items-h">
      <div className="wrap grid gap-10">
        <Reveal className="grid max-w-[60ch] gap-3">
          <h2 id="items-h" className="t-2 m-0">
            Что подарить.
          </h2>
          <p className="m-0 text-ink-2">Три вещи. На каждой трасса или гора и ваша надпись.</p>
        </Reveal>
        <ul className="m-0 grid list-none gap-x-6 gap-y-12 p-0 md:grid-cols-3">
          {mapStyles.map(
            ({ delay, src, alt, title, size, description, price, href, ariaLabel, label, caption }) => (
              <li key={src}>
                <Reveal delay={delay} className="grid gap-4">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-tile bg-plaster">
                    <Image
                      src={src}
                      alt={alt}
                      fill
                      sizes="(min-width: 768px) 30vw, 100vw"
                      className="object-cover"
                    />
                  </div>
                  <div className="grid gap-2">
                    <h3 className="t-3 m-0">{title}</h3>
                    <p className="small m-0">{size}</p>
                    <p className="m-0 max-w-[34ch] text-ink-2">{description}</p>
                    <p className="num m-0 text-[1.25rem] font-medium">{price}</p>
                    <Link className="link w-fit" href={href} aria-label={ariaLabel}>
                      {label}
                    </Link>
                    <p className="micro m-0">{caption}</p>
                  </div>
                </Reveal>
              </li>
            ),
          )}
        </ul>
      </div>
    </section>
  );
}

const steps = [
  {
    number: "01",
    title: "Выберите забег.",
    text: "Соберите карту на сайте или напишите нам город, год и имя. Трассу найдём сами, результат возьмём из протокола.",
  },
  {
    number: "02",
    title: "Посмотрите превью.",
    text: "Через 1–2 дня покажем карту с именем и временем. Это бесплатно. Правим, пока не скажете «да».",
  },
  {
    number: "03",
    title: "Заберите подарок.",
    text: "Половина оплаты после превью. Остаток при получении или перед отправкой почтой.",
  },
];

function Steps() {
  return (
    <section className="section border-t border-line" aria-labelledby="steps-h">
      <div className="wrap grid gap-10">
        <h2 id="steps-h" className="t-2 m-0">
          Как это.
        </h2>
        <div className="grid gap-6">
          <RouteRule className="hidden md:block" />
          <ol className="m-0 grid list-none gap-8 p-0 md:grid-cols-3 md:gap-6">
            {steps.map(({ number, title, text }) => (
              <li key={number} className="grid content-start gap-2">
                <span className="num text-ink-2">{number}</span>
                <h3 className="t-3 m-0">{title}</h3>
                <p className="small m-0 max-w-[36ch]">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

const packingPhotos = [
  {
    delay: 0,
    src: "/sites/tabyldy/img/gift/pack_wrap.jpg",
    alt: "Раму с картой заворачивают в белую бумагу на крафте",
  },
  {
    delay: 0.05,
    src: "/sites/tabyldy/img/gift/pack_done.jpg",
    alt: "Готовая упаковка: крафт, оранжевая лента, чёрные уголки. Имя на ленте скрыто",
  },
];

function Packing() {
  return (
    <section className="section bg-plaster" aria-labelledby="pack-h">
      <div className="wrap grid gap-10 md:grid-cols-[4fr_8fr] md:gap-[clamp(2rem,6vw,6rem)]">
        <Reveal className="grid content-start gap-4">
          <h2 id="pack-h" className="t-2 m-0">
            Уже упаковано.
          </h2>
          <p className="m-0 max-w-[40ch] text-ink-2">
            Белая бумага, крафт и лента с временем забега. Углы защищены. Внутри карточка с паспортом
            забега.
          </p>
          <p className="m-0 max-w-[40ch] text-ink-2">Можно сразу дарить.</p>
        </Reveal>
        <div className="grid grid-cols-2 gap-3">
          {packingPhotos.map(({ delay, src, alt }) => (
            <Reveal key={src} delay={delay} className="relative aspect-[4/5] overflow-hidden rounded-tile">
              <Image
                src={src}
                alt={alt}
                fill
                sizes="(min-width: 768px) 20vw, 33vw"
                className="object-cover"
              />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Questions() {
  return (
    <section className="section" aria-labelledby="faq-h">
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
          items={[
            {
              question: "Это сюрприз. Нужен ли файл маршрута?",
              answer:
                "Нет. У официального забега трасса известна, мы найдём её сами. Файл GPX или ссылка на тренировку нужны только для личного маршрута.",
            },
            {
              question: "Не знаю время на финише. Что делать?",
              answer: "Назовите забег и имя. Результат найдём в открытом протоколе и покажем вам в превью.",
            },
            {
              question: "Забег был за границей. Сделаете?",
              answer:
                "Да. Уже делали Гонконг, Париж и горный трейл в Китае. Напишите нам название забега и год.",
            },
            {
              question: "Сколько ждать?",
              answer:
                "Изготовление карты 14\u00a0дней, «Каменной вершины» 10\u00a0дней. Считаем после вашего «да» и предоплаты. Ещё до 2\u00a0дней на превью и день на доставку по Астане. Дата на карточке уже всё это включает.",
            },
            {
              question: "Как платить?",
              answer: "Kaspi. Половина после превью. Остаток при получении или перед отправкой почтой.",
            },
            {
              question: "Как забрать?",
              answer:
                `Самовывоз в Астане или курьер по городу от ${priceText("delivery.courier")}. Почтой по Казахстану от ${priceText("delivery.post")}, 3–4\u00a0дня.`,
            },
            {
              question: "Если результат не понравится?",
              answer:
                "Печатаем только после вашего «да» на превью. Перепечатаем бесплатно или вернём деньги, если брак или сломалось в доставке.",
            },
          ]}
        />
      </div>
    </section>
  );
}

function Finish() {
  return (
    <section className="section bg-plaster" aria-labelledby="final-h">
      <div className="wrap grid justify-items-start gap-8">
        <h2 id="final-h" className="t-1 m-0 max-w-[12ch]">
          <span className="accent">Нашлось.</span> Для&nbsp;одного бегуна.
        </h2>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <Link className="btn" href="/beg">
            Собрать карту
          </Link>
          <a
            className="link"
            href={whatsappWith("Здравствуйте! Хочу подарить карту забега. Забег: ")}
            target="_blank"
            rel="noreferrer"
          >
            Написать в WhatsApp
          </a>
        </div>
        <p className="micro m-0 max-w-[80ch]">
          Карта: © участники OpenStreetMap. Высоты: Copernicus DEM GLO-30 © DLR / Airbus. Названия забегов
          описывают трассу, мы не связаны с организаторами.
        </p>
      </div>
    </section>
  );
}

export function RunnerGiftPage() {
  return (
    <main className="flex-1">
      <Intro />
      <Styles />
      <Steps />
      <Packing />
      <Questions />
      <Finish />
      <BottomBar product={getProduct("relief-trassy-s-medalyu")} href="/beg" label="Собрать карту" />
    </main>
  );
}
