import Link from "next/link";
import { formatPrice } from "../data/products";
import { serviceData } from "../data/structured-data";
import { Faq } from "../faq";
import { JsonLd } from "../json-ld";
import { COUNTRY_FROM, PUZZLE_FROM } from "../puzzles/prices";
import { PuzzleStudio } from "../puzzles/puzzle-studio";

function Questions() {
  return (
    <section className="section border-t border-line" aria-labelledby="faq-h">
      <div className="wrap grid gap-8 md:grid-cols-[4fr_8fr] md:gap-[clamp(2rem,6vw,6rem)]">
        <div className="grid content-start gap-4">
          <h2 id="faq-h" className="t-2 m-0">
            Вопросы
          </h2>
          <Link href="/na-zakaz" className="link w-fit">
            Другая идея
          </Link>
        </div>
        <Faq
          forSearch
          items={[
            {
              question: "Сколько стоит?",
              answer: `Горы и города от ${formatPrice({ price: PUZZLE_FROM })}, Казахстан от ${formatPrice({ price: COUNTRY_FROM })}. Цена зависит от размера, числа деталей, высоты и коробки, она видна сразу, когда собираете пазл. Превью бесплатно, до оплаты.`,
            },
            {
              question: "Когда будет готово?",
              answer: "Срок скажем в чате. Если нужно к дате, укажите её в заявке.",
            },
            {
              question: "Можно село, аул или озеро?",
              answer: "Да. Подойдёт любое место в Казахстане и в мире, даже если его нет в списке. Напишите название или пришлите точку на карте.",
            },
            {
              question: "Чем отличаются коробки?",
              answer:
                "На картонной карта напечатана на крышке. Пластиковую печатаем на 3D-принтере, карта на ней рельефная. На обеих можно написать своё. Можно и без коробки.",
            },
            {
              question: "Как получить?",
              answer: "Самовывоз в Астане, курьер по городу или почта по Казахстану.",
            },
          ]}
        />
      </div>
    </section>
  );
}

const service = serviceData({
  name: "3D-пазлы на заказ",
  type: "Изготовление 3D-пазлов с рельефом Казахстана, гор и городов мира",
  description: "3D-пазл с рельефом: Казахстан, горы и города мира, любое место на заказ. Превью бесплатно, до оплаты.",
  path: "/pazly",
  crumb: "3D-пазлы",
});

export function PuzzlesPage() {
  return (
    <main className="flex-1">
      <JsonLd data={service} />
      <PuzzleStudio />
      <Questions />
    </main>
  );
}
