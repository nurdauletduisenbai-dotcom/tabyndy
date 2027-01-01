import Link from "next/link";
import { BottomBar } from "../bottom-bar";
import { kits } from "../data/kits";
import { soonPageData } from "../data/structured-data";
import { Faq } from "../faq";
import { JsonLd } from "../json-ld";
import { KitTile } from "../kit-tile";
import { SoonBadge } from "../soon-badge";
import { WaitingListSection } from "../waiting-list";

const PRIORITY_TILES = 3;

function Intro() {
  return (
    <section className="wrap grid gap-5 pb-10 pt-10 md:pb-14 md:pt-16">
      <SoonBadge />
      <h1 className="t-1 m-0 max-w-[16ch]">
        <span className="accent">Алматы.</span> Из&nbsp;кубиков.
      </h1>
      <p className="lead m-0 max-w-[46ch]">
        Места города наборами для сборки. Кубики печатаем сами, в Алматы.
      </p>
      <p className="small m-0 max-w-[60ch]">
        Наборы ещё не напечатаны. Макеты размыты до выхода. Цены и даты пока нет.{" "}
        <a href="#waitlist" className="link">
          Записаться в лист ожидания
        </a>
      </p>
    </section>
  );
}

function KitList() {
  return (
    <section className="wrap pb-16 md:pb-24" aria-label="Наборы">
      <ul className="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-8 p-0 md:grid-cols-3 md:gap-x-6 md:gap-y-12">
        {kits.map((kit, index) => (
          <li key={kit.slug}>
            <KitTile kit={kit} priority={index < PRIORITY_TILES} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function OwnPlace() {
  return (
    <section className="section" aria-labelledby="own-h">
      <div className="wrap grid gap-4 md:grid-cols-[5fr_7fr] md:gap-[clamp(2rem,6vw,6rem)]">
        <h2 id="own-h" className="t-2 m-0">
          Своё место. По фото.
        </h2>
        <div className="grid content-start gap-4">
          <p className="m-0 max-w-[48ch] text-ink-2">
            Ваш дом, офис компании или логотип. Первые наборы ещё в работе. Пришлите фото: макет и цену
            покажем бесплатно, срок скажем в чате.
          </p>
          <Link href="/na-zakaz?idea=kubiki#brief" className="link w-fit">
            Описать идею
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
              question: "Когда выйдут?",
              answer:
                "Даты пока нет. Сначала печатаем пробу посадки кубиков и собираем каждый набор сами. Запишитесь, и напишем первыми.",
            },
            {
              question: "Сколько стоит?",
              answer: "Цену назовём перед выходом. Сейчас её нет, придумывать не будем.",
            },
            {
              question: "Почему картинки размыты?",
              answer: "Это макеты. Наборы ещё в работе, целиком покажем готовые, когда соберём их сами.",
            },
            {
              question: "Подходят к другим конструкторам?",
              answer: "Нет. Кубик у нас свой, другого размера. Детали набора стыкуются только между собой.",
            },
            {
              question: "Можно набор своего дома?",
              answer:
                "Первые наборы ещё в работе. Пришлите фото дома, офиса или логотипа: макет и цену покажем бесплатно, срок скажем в чате.",
            },
          ]}
        />
      </div>
    </section>
  );
}

const structuredData = soonPageData(
  "Наборы из кубиков «Места Алматы»",
  { name: "Наборы из кубиков", path: "/nabory" },
  kits.map(({ slug, title }) => ({ name: title, path: `/nabory/${slug}` })),
);

export function KitsPage() {
  return (
    <main className="flex-1">
      <JsonLd data={structuredData} />
      <Intro />
      <KitList />
      <WaitingListSection subject=" на наборы «Места Алматы»" released="выйдут" />
      <OwnPlace />
      <Questions />
      <BottomBar href="/nabory#waitlist" label="Сообщить, когда выйдут" />
    </main>
  );
}
