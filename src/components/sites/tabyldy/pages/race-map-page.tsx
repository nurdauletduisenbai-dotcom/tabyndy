import Image from "next/image";
import Link from "next/link";
import { formatPrice, getProduct } from "../data/products";
import { Faq } from "../faq";
import { WHATSAPP, whatsappWith } from "../lib/links";
import { ProductTile } from "../product-tile";
import { Configurator } from "../race-map/configurator";
import { RaceCalendar } from "../race-map/race-calendar";
import { Reveal } from "../reveal";

const otherWays = [
  { href: "/podarok-begunu", label: "Как подарить карту" },
  { href: "/podarki/sertifikat", label: "Подарить сертификат" },
];

function Intro() {
  return (
    <section className="section">
      <div className="wrap grid gap-6 md:grid-cols-2 md:gap-12">
        <Reveal className="grid content-start gap-3 border-t border-ink pt-5">
          <h2 className="t-3 m-0">Для себя</h2>
          <p className="m-0 max-w-[44ch] text-ink-2">
            Забег есть в списке? Файл не нужен. Бежали свой маршрут: пришлите GPX или ссылку на тренировку.
          </p>
          <a className="link w-fit" href={WHATSAPP} target="_blank" rel="noreferrer">
            Прислать трек в WhatsApp
          </a>
        </Reveal>
        <Reveal delay={0.08} className="grid content-start gap-3 border-t border-ink pt-5">
          <h2 className="t-3 m-0">В подарок</h2>
          <p className="m-0 max-w-[44ch] text-ink-2">
            Файл не нужен. Выберите забег выше и впишите имя, результат найдём в протоколе. Не уверены в
            забеге? Подойдёт сертификат.
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-3">
            {otherWays.map(({ href, label }) => (
              <Link key={href} className="link w-fit" href={href}>
                {label}
              </Link>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Calendar() {
  return (
    <section id="races" className="section border-t border-line">
      <div className="wrap">
        <RaceCalendar />
        <p className="small mt-6">
          Нет вашего забега? Сделаем любой маршрут по GPX или ссылке на тренировку, срок такой же, как у карты
          выше.{" "}
          <a
            className="link"
            href={whatsappWith("Здравствуйте! Хочу карту своего маршрута. Забег или ссылка на тренировку: ")}
            target="_blank"
            rel="noreferrer"
          >
            Написать в WhatsApp
          </a>
        </p>
        <p className="small mt-3">
          Превью присылаем за 1–2 дня. Срок изготовления считаем после вашего «да» и предоплаты. Дата на
          карточке уже включает превью.
        </p>
      </div>
    </section>
  );
}

const details = [
  {
    title: "Рельеф",
    text: "Высоты с карты местности, печать слоями по 0,2\u00a0мм. Горы Алматы на карте выше настоящих вдвое, иначе их не видно.",
  },
  {
    title: "Линия маршрута",
    text: "Трасса забега или ваш трек, она чуть выступает над рельефом. Цвет на выбор.",
  },
  {
    title: "Подпись",
    text: "Название забега, имя, время, темп и дистанция. По-русски, по-казахски или по-английски.",
  },
  {
    title: "Рама",
    text: "У «Полного города» и «Рельефа» толстая рама из багетной мастерской и настоящее стекло. У «Трассы» рама тоньше, стекло акриловое. Крепление в комплекте.",
  },
];

const photos = [
  {
    delay: 0,
    className: "relative overflow-hidden rounded-tile col-span-2 aspect-[3/2]",
    src: "/sites/tabyldy/img/route/wall_almaty_marathon.jpg",
    alt: "Превью: рельеф трассы Almaty Marathon 2026 в рамке на стене, линия маршрута, время, темп, дистанция",
    style: { objectPosition: "50% 38%" },
  },
  {
    delay: 0.05,
    className: "relative overflow-hidden rounded-tile aspect-[4/5]",
    src: "/sites/tabyldy/img/route/real_hong_kong_closeup.jpg",
    alt: "Наша напечатанная карта Гонконгского марафона, фото крупным планом",
  },
  {
    delay: 0.1,
    className: "relative overflow-hidden rounded-tile aspect-[4/5]",
    src: "/sites/tabyldy/img/route/shelf_city_run.jpg",
    alt: "Превью: рельеф City Run Almaty 2026 в рамке на полке, вид сбоку",
  },
  {
    delay: 0.15,
    className: "relative overflow-hidden rounded-tile col-span-2 aspect-[3/2]",
    src: "/sites/tabyldy/img/route/wall_city_run.jpg",
    alt: "Превью: рельеф City Run Almaty 2026 в рамке на стене, кварталы, парки, красная линия маршрута",
    style: { objectPosition: "50% 36%" },
  },
];

function Inside() {
  return (
    <section className="section bg-plaster">
      <div className="wrap grid gap-10 md:grid-cols-[5fr_7fr] md:gap-[clamp(2rem,6vw,6rem)]">
        <Reveal className="grid content-start gap-5">
          <h2 className="t-2 m-0">Что внутри</h2>
          <dl className="m-0 grid gap-4">
            {details.map(({ title, text }) => (
              <div key={title} className="grid gap-1 border-t border-line pt-3">
                <dt className="font-semibold">{title}</dt>
                <dd className="m-0 text-ink-2">{text}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
        <div className="grid grid-cols-2 gap-3">
          {photos.map(({ delay, className, src, alt, style }) => (
            <Reveal key={src} delay={delay} className={className}>
              <Image
                src={src}
                alt={alt}
                fill
                sizes="(min-width: 768px) 32vw, 50vw"
                className="object-cover"
                style={style}
              />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const related = [
  { delay: 0, slug: "kamennaya-vershina" },
  { delay: 0.06, slug: "tajl-lyuboj-marshrut" },
  { delay: 0.12, slug: "medalnica-imennaya" },
  { delay: 0.18, slug: "brelok-gora" },
];

function Related() {
  return (
    <section className="section">
      <div className="wrap">
        <Reveal className="mb-8">
          <h2 className="t-2 m-0">Рядом с рельефом</h2>
        </Reveal>
        <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6">
          {related.map(({ delay, slug }) => (
            <Reveal key={slug} delay={delay}>
              <ProductTile slug={slug} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw" />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Questions() {
  return (
    <section className="section border-t border-line">
      <div className="wrap grid gap-8 md:grid-cols-[4fr_8fr] md:gap-[clamp(2rem,6vw,6rem)]">
        <div className="grid content-start gap-4">
          <h2 className="t-2 m-0">Вопросы</h2>
          <p className="m-0 text-ink-2">
            Свой маршрут? Пришлите GPX в{" "}
            <a className="link" href={WHATSAPP} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
            .
          </p>
        </div>
        <Faq
          items={[
            {
              question: "Нужен ли файл маршрута?",
              answer:
                "Для забега из списка не нужен: трассу найдём сами и покажем в превью. Свой маршрут делаем по файлу GPX или ссылке на тренировку.",
            },
            {
              question: "Откуда взять файл GPX?",
              answer:
                "Strava: тренировка, три точки, «Экспорт GPX». Garmin Connect: тренировка, шестерёнка, «Экспорт в GPX». Apple Watch: через приложение вроде HealthFit или RunGap, оно отдаёт GPX. Coros и Suunto: экспорт в GPX из приложения. Не получается? Пришлите ссылку на тренировку, скачаем сами.",
            },
            {
              question: "Забег ещё впереди. Можно заказать заранее?",
              answer:
                "Да. Рельеф печатаем до старта, табличку с временем добавляем после финиша. Готово через две недели после забега.",
            },
            {
              question: "Маршрут начинается от дома. Это видно?",
              answer:
                "Мы обрезаем начало и конец трека, если он выдаёт адрес. Скажите, и уберём любой участок.",
            },
            {
              question: "Медалей много, куда их?",
              answer:
                `Нужна именная медальница: силуэт вида спорта, имя, пять крючков. Цена ${formatPrice(getProduct("medalnica-imennaya"))}.`,
            },
            {
              question: "Медаль в комплекте?",
              answer:
                "Нет, медаль ваша. Хотите, чтобы она висела вместе с картой? Напишите, подскажем в чате.",
            },
            {
              question: "Если результат не понравится?",
              answer:
                "Печатаем только после того, как вы утвердите 3D-превью. Правим превью столько раз, сколько нужно.",
            },
          ]}
        />
      </div>
      <div className="wrap mt-12">
        <p className="micro max-w-[80ch]">
          Высоты: Copernicus DEM GLO-30 © DLR / Airbus. Карта: © участники OpenStreetMap. Маршрут: схема
          забега или ваш файл GPX. Названия забегов описывают трассу, мы не связаны с организаторами.
        </p>
      </div>
    </section>
  );
}

export function RaceMapPage() {
  return (
    <main className="flex-1">
      <Configurator />
      <Intro />
      <Calendar />
      <Inside />
      <Related />
      <Questions />
    </main>
  );
}
