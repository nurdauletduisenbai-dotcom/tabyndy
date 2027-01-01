"use client";

import { useRef, useState } from "react";
import { cheapest, getProduct, getVariants, productNumber } from "../data/products";
import { raceRoute } from "../data/race-routes";
import { DEFAULT_RACE, RACE_MAP, races, racesByDate, raceStatus, sampleTime } from "../data/races";
import { FramedRelief } from "../framed-relief";
import { checkTime, describeTime, formatTypedTime, TIME_ERROR } from "../lib/finish-time";
import { useSearch } from "../lib/search";
import { useAnswer } from "../lib/stored-answers";
import { useToday } from "../lib/use-today";
import { NameField } from "./name-field";
import { ProductLayout } from "./product-layout";
import { ShareButton } from "./share-button";
import { VariantChips } from "./variant-chips";

/** The framed map of a race: the picture follows the chosen race, name and finish time. */
export function RaceMapView() {
  const product = getProduct(RACE_MAP);
  const params = useSearch();
  const today = useToday();
  const [name] = useAnswer("name");
  const [raceSlug, setRaceSlug] = useState(() => {
    const requested = params.get("race");
    return races.some(({ slug }) => slug === requested) && requested ? requested : DEFAULT_RACE;
  });
  const [variantId, setVariantId] = useState(params.get("variant") ?? undefined);
  const [time, setTime] = useState("");
  const [typing, setTyping] = useState(false);
  const timeField = useRef<HTMLInputElement>(null);

  const variants = getVariants(RACE_MAP, raceSlug);
  const variant = variants.find(({ id }) => id === variantId) ?? cheapest(variants);
  const route = raceRoute(raceSlug);
  const check = checkTime(time, route.km);
  const isWrong = check === "bad" && !typing;
  const race = races.find(({ slug }) => slug === raceSlug);
  const status = race && today && raceStatus(race, today);

  const canOrder = () => {
    if (check !== "bad") return true;
    timeField.current?.scrollIntoView({ block: "center" });
    timeField.current?.focus({ preventScroll: true });
    timeField.current?.blur();
    return false;
  };

  return (
    <ProductLayout
      product={product}
      variant={variant}
      photo={
        <>
          <div data-route-start className="tile-ph grid place-items-center">
            <span className="tile-no">{productNumber(product)}</span>
            <FramedRelief
              key={raceSlug}
              route={route}
              name={name}
              time={time || sampleTime(raceSlug)}
              draw
              className="h-auto w-[76%] shadow-stage"
            />
          </div>
          <p className="micro mt-3">
            {route.map
              ? "Трасса на рисунке по схеме забега."
              : "Трасса на рисунке примерная, точную покажем в превью."}{" "}
            Файл GPX не нужен, но если есть, пришлите.
          </p>
        </>
      }
      request={{
        race: raceSlug,
        details: [
          { label: "Старт", value: route.title },
          { label: "Время", value: describeTime(time, check) },
        ],
      }}
      canOrder={canOrder}
      extraAction={<ShareButton product={product} name={name} />}
    >
      {variants.length > 1 && (
        <div className="grid gap-2">
          <VariantChips
            label="Размер или вариант"
            variants={variants}
            selected={variant?.id}
            onSelect={setVariantId}
          />
        </div>
      )}
      <NameField label="Чьё имя?" />
      <div className="grid gap-2">
        <span className="micro">Какой старт?</span>
        <div className="chips" role="group" aria-label="Старт">
          {racesByDate(today).map(({ slug, name: title }) => (
            <button
              key={slug}
              type="button"
              className="chip"
              aria-pressed={raceSlug === slug}
              onClick={() => setRaceSlug(slug)}
            >
              {title}
            </button>
          ))}
        </div>
        {status && (
          <p className="small m-0">
            {status.kind === "past" ? `${status.text} ${status.next}` : status.text}
          </p>
        )}
      </div>
      <div className="field max-w-[200px]">
        <label htmlFor="finish-time">Время на финише</label>
        <input
          ref={timeField}
          id="finish-time"
          value={time}
          maxLength={8}
          inputMode="numeric"
          placeholder={sampleTime(raceSlug)}
          autoComplete="off"
          aria-invalid={isWrong || undefined}
          aria-describedby="finish-time-hint"
          onFocus={() => setTyping(true)}
          onBlur={() => setTyping(false)}
          onChange={(event) => setTime(formatTypedTime(event.target.value))}
        />
        <span id="finish-time-hint" className={isWrong ? "field-error" : "field-hint"}>
          {isWrong ? TIME_ERROR : "Только цифры, двоеточия поставим сами. Можно позже."}
        </span>
      </div>
    </ProductLayout>
  );
}
