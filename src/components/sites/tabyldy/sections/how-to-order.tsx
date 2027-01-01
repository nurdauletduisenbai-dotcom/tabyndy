import { RouteRule } from "../route-rule";

const steps = [
  {
    title: "Пришлите фото или маршрут.",
    text: "В WhatsApp: фото человека, GPX, адрес места или просто имя.",
  },
  {
    title: "Посмотрите превью.",
    text: "Через 1–2 дня покажем, как будет выглядеть вещь. Правим, пока не скажете «да».",
  },
  {
    title: "Заберите готовое.",
    text: "Печатаем в Астане. Самовывоз, курьер или Казпочта. Брак перепечатаем.",
  },
];

export function HowToOrder() {
  return (
    <section className="section border-t border-line" aria-labelledby="steps-title">
      <div className="wrap grid gap-10">
        <h2 id="steps-title" className="t-2">
          Как заказать.
        </h2>
        <div className="grid gap-6">
          <RouteRule className="hidden md:block" />
          <ol className="grid gap-8 md:grid-cols-3 md:gap-6">
            {steps.map(({ title, text }, index) => (
              <li key={title} className="grid content-start gap-2">
                <span className="num text-ink-2">0{index + 1}</span>
                <h3 className="t-3">{title}</h3>
                <p className="small max-w-[34ch]">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
