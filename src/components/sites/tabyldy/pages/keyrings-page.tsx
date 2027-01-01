import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { getProduct } from "../data/products";
import { listData } from "../data/structured-data";
import { JsonLd } from "../json-ld";
import { KeyringPlayer } from "../keyrings/keyring-player";
import { PriceLine } from "../price-line";
import { Reveal } from "../reveal";

function Play() {
  return (
    <section className="wrap pb-14 pt-3 md:pb-24 md:pt-8">
      <KeyringPlayer>
        <h1 className="t-1 m-0 text-[clamp(2.25rem,5vw,4.5rem)] md:mb-4">
          <span className="accent">Пощёлкайте.</span> Потом закажите.
        </h1>
      </KeyringPlayer>
    </section>
  );
}

interface KeyringItem {
  slug: string;
  /** A wide place shows both photos on large screens too. */
  isWide: boolean;
  photos: [src: string, alt: string][];
  text: string;
}

const keyrings: KeyringItem[] = [
  {
    slug: "brelok-yurta",
    isWide: true,
    photos: [
      ["/sites/tabyldy/img/brelki/yurta.jpg", "Белый брелок-юрта с оранжевой решёткой на стальном кольце"],
      ["/sites/tabyldy/img/brelki/yurta_2.jpg", "Юрта в разрезе: внутри видна пружина щелчка"],
    ],
    text: "Юрта чуть больше грецкого ореха. По стене идёт кереге, деревянная решётка. Сверху шаңырақ, круглый венец юрты.",
  },
  {
    slug: "brelok-shanyraq",
    isWide: false,
    photos: [
      ["/sites/tabyldy/img/brelki/shanyraq.jpg", "Оранжевый шаңырақ-гироскоп висит на кольце"],
      ["/sites/tabyldy/img/brelki/shanyraq_2.jpg", "Кольца шаңырақа повёрнуты в разные стороны"],
    ],
    text: "Шаңырақ, круглый венец юрты, внутри двух колец. Крутните пальцем, и всё вращается в разные стороны.",
  },
  {
    slug: "brelok-koza",
    isWide: false,
    photos: [
      ["/sites/tabyldy/img/brelki/koza.jpg", "Белая коза с оранжевыми рогами и бирка с именем"],
      ["/sites/tabyldy/img/brelki/koza_2.jpg", "Коза согнута в шарнирах"],
    ],
    text: "Коза, символ 2027 года. Год Козы по лунному календарю идёт с 6 февраля 2027.",
  },
  {
    slug: "brelok-gora",
    isWide: true,
    photos: [
      ["/sites/tabyldy/img/brelki/gora.jpg", "Белая гора с оранжевой тропой на серой плите, брелок"],
      ["/sites/tabyldy/img/brelki/gora_2.jpg", "Гора и механизм щелчка по частям"],
    ],
    text: "Маленькая «Каменная вершина» на ключах. Рельеф построен по карте высот, в середине чуть приподнят: там механизм. По склону идёт оранжевая тропа, если маршрут известен.",
  },
  {
    slug: "brelok-kpp",
    isWide: true,
    photos: [
      ["/sites/tabyldy/img/brelki/kpp.jpg", "Чёрная мини-коробка передач с оранжевым рычагом и номером 777 KZT 02"],
      ["/sites/tabyldy/img/brelki/kpp_2.jpg", "Рычаг на шестой передаче"],
    ],
    text: "Маленькая коробка передач на ключах. Рычаг переключается по шести передачам и в каждой встаёт со щелчком.",
  },
  {
    slug: "brelok-kliker",
    isWide: false,
    photos: [
      ["/sites/tabyldy/img/brelki/kliker.jpg", "Кликер с буквами А, Й, Я на клавишах"],
      ["/sites/tabyldy/img/brelki/kliker_2.jpg", "Клавиша с буквой нажата"],
    ],
    text: "Брелок с клавишами. Каждая буква стоит на своей, нажимаете, и она щёлкает.",
  },
];

function KeyringCard({ slug, isWide, photos, text }: KeyringItem) {
  const product = getProduct(slug);
  const href = `/podarki/${slug}`;
  return (
    <article className="grid gap-5">
      <Link
        href={href}
        className={cn("group grid grid-cols-2 gap-2.5 md:gap-3", !isWide && "md:grid-cols-1")}
        aria-label={product.name}
      >
        {photos.map(([src, alt], index) => (
          <span
            key={src}
            className={cn(
              "relative aspect-[4/5] overflow-hidden rounded-tile bg-paper",
              !isWide && (index ? "md:hidden" : "md:aspect-[8/7]"),
            )}
          >
            <Image
              src={src}
              alt={alt}
              fill
              sizes={`(min-width: 768px) ${isWide || index ? 28 : 40}vw, 50vw`}
              className={cn(
                "object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]",
                index === 0 && "object-[50%_30%]",
              )}
            />
          </span>
        ))}
      </Link>
      <div className="grid justify-items-start gap-2">
        <h3 className="t-3 m-0">
          <Link href={href}>{product.name}</Link>
        </h3>
        <p className="m-0 max-w-[46ch] text-ink-2">{text}</p>
        <PriceLine product={product} />
      </div>
    </article>
  );
}

function KeyringList() {
  return (
    <section className="section bg-plaster" aria-labelledby="all-h">
      <div className="wrap grid gap-10 md:gap-16">
        <div className="grid gap-4 md:grid-cols-[7fr_5fr] md:items-end">
          <h2 id="all-h" className="t-2 m-0">
            Каждый <span className="whitespace-nowrap">что-то</span> делает.
          </h2>
          <p className="m-0 max-w-[44ch] text-ink-2">
            Сначала пришлём картинку с вашим текстом и цветом. Печатаем после вашего «да» и предоплаты. Брак
            перепечатаем или вернём деньги.
          </p>
        </div>
        <ul className="m-0 grid list-none gap-x-6 gap-y-12 p-0 md:grid-cols-12 md:gap-y-20">
          {keyrings.map((item) => (
            <li key={item.slug} className={item.isWide ? "md:col-span-7" : "md:col-span-5"}>
              <Reveal>
                <KeyringCard {...item} />
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

const groups = [
  {
    id: "batch-h",
    title: "Для команды или клуба.",
    text: "От 10 штук, на каждом своё имя. Цены за партию и сроки в разделе для компаний.",
    href: "/kompaniyam",
    label: "Компаниям",
  },
  {
    title: "Придумаем ваш.",
    text: "Другая гора, логотип или своя идея с механизмом. Скажем цену и срок до начала работы.",
    href: "/na-zakaz",
    label: "Индивидуальный заказ",
  },
];

function Groups() {
  return (
    <section className="section" aria-labelledby="batch-h">
      <div className="wrap grid gap-12 md:grid-cols-2 md:gap-6">
        {groups.map(({ id, title, text, href, label }) => (
          <div key={title} className="grid content-start justify-items-start gap-4 md:pr-10">
            <h2 id={id} className="t-3 m-0">
              {title}
            </h2>
            <p className="m-0 max-w-[44ch] text-ink-2">{text}</p>
            <Link href={href} className="link">
              {label}
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}

const list = () =>
  listData(
    "Брелоки на заказ в Астане",
    keyrings.map(({ slug }) => getProduct(slug)),
    [{ name: "Брелоки", path: "/brelki" }],
  );

export function KeyringsPage() {
  return (
    <main className="flex-1">
      <JsonLd data={list()} />
      <Play />
      <KeyringList />
      <Groups />
    </main>
  );
}
