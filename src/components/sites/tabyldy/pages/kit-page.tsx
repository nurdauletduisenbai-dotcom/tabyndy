import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { BottomBar } from "../bottom-bar";
import { type Kit, kits } from "../data/kits";
import { pageData } from "../data/structured-data";
import { JsonLd } from "../json-ld";
import { KitTile } from "../kit-tile";
import { SoonBadge } from "../soon-badge";
import { WaitingList } from "../waiting-list";

const facts = [
  { title: "Цена", text: "Назовём перед выходом." },
  { title: "Сейчас", text: "Набор в работе. Целиком покажем, когда соберём." },
];
const OTHERS_SHOWN = 3;

function KitIntro({ kit }: { kit: Kit }) {
  return (
    <section className="wrap grid gap-8 pt-6 pb-16 md:grid-cols-[7fr_5fr] md:grid-rows-[auto_1fr] md:gap-x-[clamp(2rem,5vw,5rem)] md:gap-y-6 md:pb-24">
      <div className="grid content-start gap-4 md:col-start-2 md:gap-6">
        <div className="flex flex-wrap items-center gap-3">
          <SoonBadge />
          <p className="small m-0">Набор из кубиков</p>
        </div>
        <h1 className="t-1 m-0">{kit.title}</h1>
        <p className="lead m-0">{kit.lead}</p>
      </div>
      <figure className="m-0 grid content-start gap-3 md:col-start-1 md:row-span-2 md:row-start-1">
        <div className="tile-ph aspect-square md:aspect-[4/5]">
          <Image
            src={kit.image}
            alt={kit.alt}
            fill
            priority
            sizes="(min-width: 768px) 56vw, 100vw"
            className="object-cover"
          />
        </div>
        <figcaption className="micro">Макет размыт до выхода набора.</figcaption>
      </figure>
      <div className="grid content-start gap-6 md:col-start-2">
        <dl className="m-0 grid">
          {facts.map(({ title, text }) => (
            <div
              key={title}
              className="grid gap-1 border-t border-line py-3 last:border-b sm:grid-cols-[7rem_1fr] sm:gap-4"
            >
              <dt className="font-semibold">{title}</dt>
              <dd className="m-0 text-ink-2">{text}</dd>
            </div>
          ))}
        </dl>
        <WaitingList id="waitlist" subject={`. Набор из кубиков: ${kit.title}`} released="выйдет" />
      </div>
    </section>
  );
}

function OtherKits({ slug }: { slug: string }) {
  const index = kits.findIndex((kit) => kit.slug === slug);
  const others = [...kits.slice(index + 1), ...kits.slice(0, index)].slice(0, OTHERS_SHOWN);
  return (
    <section className="section border-t border-line" aria-labelledby="more-h">
      <div className="wrap grid gap-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="more-h" className="t-2 m-0">
            Другие места.
          </h2>
          <Link href="/nabory" className="link">
            Все наборы
          </Link>
        </div>
        <ul className="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-8 p-0 md:grid-cols-3 md:gap-x-6">
          {others.map((kit, position) => (
            <li key={kit.slug} className={cn(position === 2 && "hidden md:block")}>
              <KitTile kit={kit} />
            </li>
          ))}
        </ul>
        <p className="m-0 text-ink-2">
          Хотите свой дом или офис из кубиков?{" "}
          <Link href="/na-zakaz?idea=kubiki#brief" className="link">
            Пришлите фото
          </Link>
          . Макет и цену покажем бесплатно, срок скажем в чате.
        </p>
      </div>
    </section>
  );
}

export function KitPage({ slug }: { slug: string }) {
  const kit = kits.find((item) => item.slug === slug);
  if (!kit) throw new Error(`Unknown kit: ${slug}`);
  const path = `/nabory/${slug}`;
  return (
    <main className="flex-1">
      <JsonLd
        data={pageData([
          { name: "Наборы из кубиков", path: "/nabory" },
          { name: kit.title, path },
        ])}
      />
      <div className="wrap pt-6 md:pt-10">
        <Link href="/nabory" className="link-nav small">
          Все наборы
        </Link>
      </div>
      <KitIntro kit={kit} />
      <OtherKits slug={slug} />
      <BottomBar href={`${path}#waitlist`} label="Сообщить, когда выйдет" />
    </main>
  );
}
