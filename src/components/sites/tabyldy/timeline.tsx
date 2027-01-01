"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { formatDay, readyDate } from "./lib/dates";
import { useToday } from "./lib/use-today";
import { RouteLine } from "./route-line";

const HORIZONTAL_FROM = 736;
const REMEASURE_MS = [300, 1200];
const DEFAULT_LEAD_DAYS = 7;

const steps = [
  { title: "Заявка", text: "Напишите в WhatsApp или оставьте заявку на сайте." },
  { title: "Превью за 1–2 дня", text: "Правим, пока вы не напишете «да»." },
  { title: "Печать", text: "Начинаем после вашего «да» и предоплаты." },
];

interface Track {
  horizontal: boolean;
  length: number;
  from: number;
  to: number;
}

/** Four steps of an order joined by the orange line. */
export function Timeline({ leadDays = DEFAULT_LEAD_DAYS }: { leadDays?: number }) {
  const today = useToday();
  const list = useRef<HTMLOListElement>(null);
  const [track, setTrack] = useState<Track | null>(null);

  const measure = useCallback(() => {
    const items = list.current?.querySelectorAll("li");
    if (!list.current || !items || items.length < 2) return;
    const box = list.current.getBoundingClientRect();
    const first = items[0].getBoundingClientRect();
    const last = items[items.length - 1].getBoundingClientRect();
    const horizontal = box.width >= HORIZONTAL_FROM;
    setTrack(
      horizontal
        ? {
            horizontal,
            length: Math.round(box.width),
            from: first.left - box.left + 6,
            to: last.left - box.left + 6,
          }
        : {
            horizontal,
            length: Math.round(box.height),
            from: first.top - box.top + 14,
            to: last.top - box.top + 14,
          },
    );
  }, []);

  useLayoutEffect(() => {
    const observer = new ResizeObserver(measure);
    if (list.current) observer.observe(list.current);
    void document.fonts?.ready.then(measure);
    const timers = REMEASURE_MS.map((delay) => window.setTimeout(measure, delay));
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      observer.disconnect();
    };
  }, [measure]);

  const ready = today ? `Готово к ${formatDay(readyDate(leadDays, today))}` : "Готово к вашей дате";
  const allSteps = [...steps, { title: ready, text: "Самовывоз, курьер или почта. Дата на карточке вещи." }];

  return (
    <ol ref={list} className="relative grid gap-9 md:grid-cols-4 md:gap-6" aria-label="Этапы заказа">
      {track && (
        <RouteLine
          width={track.horizontal ? track.length : 16}
          height={track.horizontal ? 16 : track.length}
          points={
            track.horizontal
              ? [
                  [track.from, 8],
                  [track.to, 8],
                ]
              : [
                  [8, track.from],
                  [8, track.to],
                ]
          }
          weight={2}
          draw="mount"
          delay={0.3}
          className="absolute top-0 left-0"
        />
      )}
      {allSteps.map(({ title, text }, index) => (
        <li key={index} className="grid content-start gap-2 pl-9 md:pt-9 md:pl-0">
          <span className="micro num">{String(index + 1).padStart(2, "0")}</span>
          <h3 className="t-3">{title}</h3>
          <p className="small max-w-[30ch]">{text}</p>
        </li>
      ))}
    </ol>
  );
}
