"use client";

import Link from "next/link";
import { useToday } from "../lib/use-today";
import { FlameIcon } from "./flame-icon";

const parts = [
  { title: "Имя и гора", text: "Настоящие цифры именно этой горы." },
  { title: "Видео от вас", text: "До полутора минут, с вашего телефона." },
  { title: "Записка", text: "Несколько строк от вас на вершине." },
];

/** The greeting on show is a New Year one: from December to the middle of January. */
const isNewYearSeason = (today: Date) =>
  today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() < 15);

interface GreetingBlockProps {
  title: string;
  lead: string;
  summary: string;
  /** How long the video and the note are kept. */
  storage: string;
}

/** Explains the video greeting next to a phone that plays its beginning. */
export function GreetingBlock({ title, lead, summary, storage }: GreetingBlockProps) {
  const today = useToday();
  return (
    <section className="iskra-block" aria-labelledby="greeting-title">
      <div className="iskra-phone">
        <video
          src="/sites/tabyldy/iskra/pokaz.mp4"
          poster="/sites/tabyldy/iskra/pokaz.jpg"
          autoPlay
          muted
          loop
          playsInline
          aria-label="Начало интерактивного видеопоздравления: гора поднимается из облаков"
        />
      </div>
      <div className="grid content-center gap-7">
        <div className="grid gap-4">
          <p className="m-0 flex items-center gap-2 font-medium">
            <FlameIcon size={22} />
            Интерактивное видеопоздравление
          </p>
          <h2 id="greeting-title" className="t-2 m-0">
            {title}
          </h2>
          <p className="lead m-0">{lead}</p>
        </div>
        <dl className="m-0 grid">
          {parts.map((part) => (
            <div key={part.title} className="iskra-part">
              <dt>{part.title}</dt>
              <dd>{part.text}</dd>
            </div>
          ))}
        </dl>
        <p className="m-0 max-w-[44ch] font-medium">{summary}</p>
        <div className="grid justify-items-start gap-3">
          <Link href="/iskra" className="btn iskra-btn">
            Посмотреть начало
          </Link>
          <p className="micro m-0">
            {today && isNewYearSeason(today)
              ? "Сейчас поздравление новогоднее, к другому празднику соберём своё: спросите в чате."
              : "К вашему празднику соберём своё поздравление: спросите в чате."}{" "}
            Видео и записку видит только тот, у кого есть ссылка. {storage}
          </p>
        </div>
      </div>
    </section>
  );
}
