import Image from "next/image";
import type { SavedOrder } from "@/lib/orders/order-store";
import { StatusButtons } from "./status-buttons";

const PICTURE = /\.(jpe?g|png|webp|gif)$/i;

const when = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Asia/Almaty",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

function chatWith({ phone, buyer, number }: SavedOrder) {
  const hello = `Здравствуйте${buyer ? `, ${buyer}` : ""}! Это Magic Puzzle, пишем по заявке ${number}.`;
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(hello)}`;
}

export function OrderCard({ order }: { order: SavedOrder }) {
  const { number, status, createdAt, phone, buyer, total } = order;
  const files = order.files.map((name, index) => ({ name, href: `/zayavki/${number}/${index + 1}` }));
  const pictures = files.filter(({ name }) => PICTURE.test(name));
  const others = files.filter(({ name }) => !PICTURE.test(name));
  // Shown apart: the total above, the files as pictures and links.
  const rows = order.rows.filter(({ label }) => label !== "Итого" && label !== "Файлы");

  return (
    <article className="grid gap-6 rounded-tile bg-plaster p-5 md:p-7" aria-labelledby={`order-${number}`}>
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id={`order-${number}`} className="t-4 num m-0">
          {number}
        </h2>
        <span className="t-4 num">{total}</span>
        <span className="small w-full">
          {createdAt && `${when.format(createdAt)} · `}
          {phone}
          {buyer && ` · ${buyer}`}
        </span>
      </header>

      {pictures.length > 0 && (
        <ul className="m-0 flex list-none flex-wrap gap-3 p-0">
          {pictures.map(({ name, href }) => (
            <li key={href}>
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                className="relative block h-36 w-44 overflow-hidden rounded-s bg-paper"
              >
                {/* Not through the optimizer: it has no access to a signed-in owner's files. */}
                <Image src={href} alt={name} fill unoptimized className="object-contain" />
              </a>
            </li>
          ))}
        </ul>
      )}

      <dl className="m-0 grid gap-x-6 gap-y-2 md:grid-cols-[10rem_1fr]">
        {rows.map(({ label, value }, index) => (
          <div key={index} className="contents">
            <dt className="small">{label}</dt>
            <dd className="m-0 mb-2 whitespace-pre-line [overflow-wrap:anywhere] md:mb-0">{value}</dd>
          </div>
        ))}
        {others.length > 0 && (
          <div className="contents">
            <dt className="small">Файлы</dt>
            <dd className="m-0 flex flex-wrap gap-x-4 gap-y-1">
              {others.map(({ name, href }) => (
                <a key={href} className="link" href={href} download={name}>
                  {name}
                </a>
              ))}
            </dd>
          </div>
        )}
      </dl>

      <footer className="flex flex-wrap items-center justify-between gap-4">
        <StatusButtons number={number} status={status} />
        <a className="btn" href={chatWith(order)} target="_blank" rel="noreferrer">
          Написать в WhatsApp
        </a>
      </footer>
    </article>
  );
}
