"use client";

import Image from "next/image";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { BottomBar } from "../bottom-bar";
import { formatPrice, getProduct } from "../data/products";
import { type RaceRoute, raceRoute } from "../data/race-routes";
import { RACE_MAP, type Race, races, racesByDate, raceStatus, sampleTime, stylesFor } from "../data/races";
import { FramedRelief } from "../framed-relief";
import { checkTime, describeTime, formatPace, formatTypedTime, TIME_ERROR, type TimeCheck } from "../lib/finish-time";
import { whatsappWith } from "../lib/links";
import { NAME_MAX, SAMPLE_NAME, useAnswer } from "../lib/stored-answers";
import { withFullStop } from "../lib/typography";
import { useToday } from "../lib/use-today";
import { useOrder } from "../order/order-context";
import { PriceLine } from "../price-line";
import { type Point, RouteLine } from "../route-line";
import { BUILDER_ID, chooseRace, useRaceChoice } from "./race-choice";

/** Names too long for a chip. */
const chipNames: Record<string, string | undefined> = {
  "almaty-half-2026": "Almaty Half",
  "ironman-astana-2026": "IRONMAN 70.3",
};

/** Below this width the picture is above the fields and there is nothing to connect. */
const LINE_MIN_WIDTH = 960;
const AFTER_FINISH = "через две недели после финиша";

interface Line {
  width: number;
  height: number;
  points: Point[];
}

/** The orange line from the route on the map down to the name field. */
function useRouteToName() {
  const grid = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const [line, setLine] = useState<Line | null>(null);

  const measure = useCallback(() => {
    if (!grid.current || !stage.current || !field.current || window.innerWidth < LINE_MIN_WIDTH) {
      setLine(null);
      return;
    }
    const box = grid.current.getBoundingClientRect();
    const from = stage.current.getBoundingClientRect();
    const to = field.current.getBoundingClientRect();
    const map = stage.current.querySelector("svg")?.getBoundingClientRect();
    const startX = (map ? map.left + 0.22 * map.width : from.left + 40) - box.left;
    const startY = (map ? map.top + 0.24 * map.height : from.top + 0.2 * from.height) - box.top;
    const turnX = (to.right + from.left) / 2 - box.left;
    const endY = to.bottom - box.top - 2;
    setLine({
      width: box.width,
      height: box.height,
      points: [
        [startX, startY],
        [turnX, startY],
        [turnX, endY],
        [to.right - box.left + 8, endY],
      ],
    });
  }, []);

  useLayoutEffect(() => {
    const observer = new ResizeObserver(measure);
    [grid, stage, field].forEach(({ current }) => current && observer.observe(current));
    // The map sticks to the window, so the line moves with the page.
    window.addEventListener("scroll", measure, { passive: true });
    void document.fonts?.ready.then(measure);
    const timer = window.setTimeout(measure, 600);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
      window.removeEventListener("scroll", measure);
    };
  }, [measure]);

  return { grid, stage, field, line };
}

function timeHint(time: string, check: TimeCheck, isTyping: boolean, route: RaceRoute, sample: string) {
  if (check === "ok") return `Темп ${formatPace(time, route.km)} на км, считаем сами.`;
  if (!isTyping && check === "fast") {
    return `Для ${route.kmLabel} км слишком быстро. Допишите секунды или назовите другую дистанцию в чате.`;
  }
  if (!isTyping && check === "slow") {
    return `Для ${route.kmLabel} км слишком долго. Проверьте время или назовите другую дистанцию в чате.`;
  }
  return `Только цифры: ${sample.replace(/\D/g, "")} станет ${sample}.`;
}

function RaceField({ race, route, today }: { race: Race; route: RaceRoute; today: Date | null }) {
  const status = today && raceStatus(race, today);
  const isDateSure = race.exact || status?.kind === "past";
  return (
    <div className="grid gap-3">
      <span className="micro" id="race-label">
        Забег
      </span>
      <div className="chips" role="group" aria-labelledby="race-label">
        {racesByDate(today).map(({ slug, name }) => (
          <button
            key={slug}
            type="button"
            className="chip"
            aria-pressed={slug === race.slug}
            onClick={() => chooseRace({ race: slug })}
          >
            {chipNames[slug] ?? name}
          </button>
        ))}
      </div>
      <p className="small m-0">
        {race.city}, {isDateSure ? race.date : `${race.date}, дата уточняется`}.
        {status && ` ${withFullStop(status.text)}`}{" "}
        {route.map
          ? "Трасса на макете по схеме забега."
          : "Трасса на макете примерная, точную покажем в превью."}{" "}
        Файл GPX не нужен, но если есть, пришлите.
      </p>
    </div>
  );
}

/** Race, name, time and map style on one side; the framed map that follows them on the other. */
export function Configurator() {
  const order = useOrder();
  const today = useToday();
  const { race: raceSlug, style: styleId, time } = useRaceChoice();
  const [name, setName] = useAnswer("name");
  const [isTyping, setIsTyping] = useState(false);
  const [isTimeRejected, setIsTimeRejected] = useState(false);
  const timeInput = useRef<HTMLInputElement>(null);
  const { grid, stage, field, line } = useRouteToName();

  const race = races.find(({ slug }) => slug === raceSlug) ?? races[0];
  const route = raceRoute(race.slug);
  const styles = stylesFor(race);
  const style =
    styles.find(({ id }) => id === styleId) ??
    styles.reduce((best, item) => (item.price < best.price ? item : best));
  const sample = sampleTime(race.slug);
  const check = checkTime(time, route.km);
  const isTimeWrong = check === "bad" && (!isTyping || isTimeRejected);
  const status = today && raceStatus(race, today);
  const when = status && status.kind !== "past" ? AFTER_FINISH : undefined;
  const product = { ...getProduct(RACE_MAP), price: style.price, priceFrom: false };
  const price = formatPrice({ price: style.price });

  const isTimeKnown = check !== "empty" && check !== "bad";
  const chat = whatsappWith(
    `Здравствуйте! Хочу карту трассы ${route.title}, вариант «${style.title}», 40 × 50 см. ` +
      `Имя на вещи: ${name || "напишу в чате"}. Время: ${isTimeKnown ? time : "пришлю"}.`,
  );

  const openOrder = () => {
    if (check === "bad") {
      setIsTimeRejected(true);
      timeInput.current?.focus({ preventScroll: true });
      timeInput.current?.scrollIntoView({ block: "center" });
      return;
    }
    order.open({
      product: RACE_MAP,
      variant: style.id,
      race: race.slug,
      details: [
        { label: "Старт", value: route.title },
        { label: "Время", value: describeTime(time, check) },
      ],
      when,
    });
  };

  return (
    <section className="beg-hero" aria-label="Рельеф вашей трассы">
      <div className="wrap">
        <div ref={grid} className="beg-grid relative">
          {line && <RouteLine {...line} className="beg-route" draw="mount" delay={0.4} />}
          <div className="beg-head">
            <h1 className="t-hero m-0 text-[min(72px,12.5vw)]">
              <span className="accent">Ваш</span> финиш.
              <br />
              На стене.
            </h1>
            <p className="lead mt-5">Выберите забег. Впишите имя и время.</p>
          </div>

          <div ref={stage} className="beg-stage">
            <div className="beg-frame">
              <FramedRelief
                key={race.slug}
                route={route}
                name={name}
                time={time || sample}
                draw
                className="aspect-[4/5]"
              />
            </div>
          </div>

          <div
            id={BUILDER_ID}
            tabIndex={-1}
            role="group"
            aria-label="Соберите свою карту"
            className="beg-ctl"
          >
            <RaceField race={race} route={route} today={today} />

            <div className="grid gap-6">
              <div ref={field} className="field field-lg">
                <label htmlFor="race-map-name">Чьё имя?</label>
                <input
                  id="race-map-name"
                  value={name}
                  placeholder={SAMPLE_NAME}
                  maxLength={NAME_MAX}
                  autoComplete="off"
                  autoCapitalize="words"
                  enterKeyHint="next"
                  onChange={(event) => setName(event.target.value)}
                />
              </div>
              <div className={cn("field field-lg max-w-[320px]", isTimeWrong && "field-error")}>
                <label htmlFor="race-map-time">Время на финише</label>
                <input
                  ref={timeInput}
                  id="race-map-time"
                  value={time}
                  placeholder={sample}
                  inputMode="numeric"
                  maxLength={8}
                  autoComplete="off"
                  enterKeyHint="done"
                  aria-invalid={isTimeWrong || undefined}
                  aria-describedby="race-map-time-hint"
                  onFocus={() => setIsTyping(true)}
                  onBlur={() => setIsTyping(false)}
                  onChange={(event) => {
                    chooseRace({ time: formatTypedTime(event.target.value) });
                    setIsTimeRejected(false);
                  }}
                />
                <span id="race-map-time-hint" className={isTimeWrong ? "field-error" : "field-hint"}>
                  {isTimeWrong ? TIME_ERROR : timeHint(time, check, isTyping, route, sample)}
                </span>
              </div>
            </div>

            <div className="grid gap-3">
              <span className="micro" id="map-style-label">
                Вариант карты, 40 × 50 см
              </span>
              <div className="chips" role="group" aria-labelledby="map-style-label">
                {styles.map(({ id, title, price: stylePrice }) => (
                  <button
                    key={id}
                    type="button"
                    className="chip"
                    aria-pressed={id === style.id}
                    onClick={() => chooseRace({ style: id })}
                  >
                    {title} · {formatPrice({ price: stylePrice })}
                  </button>
                ))}
              </div>
              <div className="beg-style">
                <Image
                  key={style.id}
                  src={style.sample}
                  alt={style.sampleAlt}
                  width={960}
                  height={720}
                  sizes="132px"
                />
                <p className="small m-0">
                  {style.body} {style.frame}
                </p>
              </div>
            </div>

            <div className="grid gap-4">
              <PriceLine product={product} price={style.price} when={when} />
              <div className="hidden flex-wrap items-center gap-x-6 gap-y-3 md:flex">
                <button type="button" className="btn" aria-haspopup="dialog" onClick={openOrder}>
                  Заказать такую · {price}
                </button>
                <a className="link text-[0.9375rem]" href={chat} target="_blank" rel="noreferrer">
                  Написать в WhatsApp
                </a>
              </div>
              <a
                className="link w-fit text-[0.9375rem] md:hidden"
                href={chat}
                target="_blank"
                rel="noreferrer"
              >
                Написать в WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
      <BottomBar product={product} when={when} label="Заказать такую" onAction={openOrder} />
    </section>
  );
}
