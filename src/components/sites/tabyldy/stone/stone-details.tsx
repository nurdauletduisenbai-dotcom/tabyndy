import Image from "next/image";
import { priceText } from "../data/prices";
import { GUARANTEE } from "../lib/links";

const parts = [
  {
    title: "Гора",
    text: "12\u00a0×\u00a012\u00a0см, высота 5\u00a0или\u00a07\u00a0см. Матовый пластик под мрамор.",
  },
  { title: "Маршрут", text: "Красная линия по вашему файлу, выступает над склоном. Можно и без неё." },
  { title: "Надпись", text: "Вырезана в передней стенке на глубину 1 мм." },
  { title: "Плита", text: "Натуральный камень 15\u00a0×\u00a015\u00a0см. Оттенок у каждой свой." },
  {
    title: "Большая",
    get text() {
      return `Гора 18,5 × 18,5 см, высота 11 см, плита 22\u00a0×\u00a022\u00a0см. ${priceText("kamennaya-vershina.big")}.`;
    },
  },
  { title: "Порядок", text: "Проверим рельеф и надпись, пришлём превью. Печатаем после вашего «да»." },
];

export function StoneDetails() {
  return (
    <section className="section pb-0" aria-labelledby="made-h">
      <div className="grid gap-x-6 gap-y-10 md:grid-cols-12">
        <figure className="grid gap-3 md:col-span-7">
          <div className="relative aspect-[4/5] overflow-hidden rounded-tile bg-plaster">
            <Image
              src="/sites/tabyldy/img/gift/stone_clean.jpg"
              alt="Белая гора с красной тропой и вырезанной надписью Big Almaty Peak на серой каменной плите"
              fill
              sizes="(min-width: 1240px) 700px, (min-width: 768px) 56vw, 100vw"
              className="object-cover"
            />
          </div>
          <figcaption className="micro">Большой Алматинский пик. Фото обработано.</figcaption>
        </figure>
        <div className="grid content-start gap-8 md:col-span-5 md:pl-10 lg:pl-14">
          <h2 id="made-h" className="t-2">
            Из чего она сделана.
          </h2>
          <dl className="m-0 grid">
            {parts.map(({ title, text }) => (
              <div key={title} className="grid grid-cols-[96px_1fr] gap-4 border-t border-line py-4">
                <dt className="font-medium">{title}</dt>
                <dd className="m-0 text-ink-2">{text}</dd>
              </div>
            ))}
          </dl>
          <p className="small m-0">{GUARANTEE}</p>
        </div>
      </div>
    </section>
  );
}
