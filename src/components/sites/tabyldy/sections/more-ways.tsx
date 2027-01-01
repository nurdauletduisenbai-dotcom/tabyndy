import Link from "next/link";

const items = [
  {
    title: "Есть своя идея?",
    text: "Опишите, что нужно. Скажем цену и срок до начала работы.",
    links: [{ href: "/na-zakaz", label: "Индивидуальный заказ" }],
  },
  {
    title: "Подарки команде?",
    text: "Именные подарки сотрудникам, серии деталей, упаковка с логотипом.",
    links: [{ href: "/kompaniyam", label: "Компаниям" }],
  },
  {
    title: "Скоро.",
    text: "Места Алматы наборами для сборки. Лампы вместе с гончарной мастерской.",
    links: [
      { href: "/nabory", label: "Из кубиков" },
      { href: "/lampy", label: "Лампы" },
    ],
  },
];

export function MoreWays() {
  return (
    <section className="border-t border-line py-12 md:py-16" aria-label="Ещё">
      <ul className="wrap grid gap-10 md:grid-cols-3 md:gap-6">
        {items.map(({ title, text, links }) => (
          <li key={title} className="grid content-start gap-3 md:pr-8">
            <h2 className="t-3">{title}</h2>
            <p className="text-ink-2">{text}</p>
            <p className="flex flex-wrap gap-x-5 gap-y-2">
              {links.map(({ href, label }) => (
                <Link key={href} href={href} className="link w-fit">
                  {label}
                </Link>
              ))}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
