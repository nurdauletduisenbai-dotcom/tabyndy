"use client";

import { useReducedMotion } from "motion/react";
import Image from "next/image";
import { type KeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { BottomBar } from "../bottom-bar";
import { peaks } from "../data/peaks";
import { getProduct } from "../data/products";
import { moveRadioWithArrows } from "../lib/radio-keys";
import { useOrder } from "../order/order-context";
import type { OrderRow } from "../order/order-draft";
import { PriceLine } from "../price-line";
import { KeyringStage, type KeyringStageHandle } from "./keyring-stage";
import { type KeyringId, keyrings, posterOf } from "./keyrings";
import type { KeyringState } from "./scene/model";

const PHONE = "(max-width: 767px)";
/** The stage grows back this long after the keyboard closes. */
const GROW_BACK_MS = 300;
const NO_TEXT = "без надписи";

interface Choice {
  text?: string;
  color?: string;
  place?: string;
}

interface KeyringPlayerProps {
  /** One keyring without the tabs, for its own product page. */
  only?: KeyringId;
  /** The heading. */
  children: ReactNode;
}

/** A keyring in 3D with the visitor's text and colours, and the order button. */
export function KeyringPlayer({ only, children }: KeyringPlayerProps) {
  const order = useOrder();
  const still = useReducedMotion();
  const [id, setId] = useState<KeyringId>(only ?? keyrings[0].id);
  const [choices, setChoices] = useState<Partial<Record<KeyringId, Choice>>>({});
  const [isTextMissing, setIsTextMissing] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimer = useRef(0);
  const field = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const stage = useRef<KeyringStageHandle>(null);
  useEffect(() => () => window.clearTimeout(typingTimer.current), []);

  const keyring = keyrings.find((item) => item.id === id) ?? keyrings[0];
  const product = getProduct(keyring.slug);
  const isMountain = id === "gora";
  const choice = choices[id] ?? {};
  const color = keyring.colors.find((item) => item.id === choice.color) ?? keyring.colors[0];
  const peak = peaks.find((item) => item.id === choice.place) ?? peaks[0];
  const sample = isMountain ? `${peak.ele} М` : (keyring.text?.sample ?? "");
  const text = choice.text ?? sample;
  const state = useMemo<KeyringState>(
    () => ({ text, main: color.main, accent: color.accent, place: peak.id }),
    [text, color, peak],
  );

  const choose = (change: Choice) =>
    setChoices((current) => ({ ...current, [id]: { ...current[id], ...change } }));

  const scrollToField = (block: ScrollLogicalPosition) => {
    if (!window.matchMedia(PHONE).matches) return;
    requestAnimationFrame(() =>
      field.current?.scrollIntoView({ block, behavior: still ? "auto" : "smooth" }),
    );
  };

  const openOrder = async () => {
    const inscription = text.trim();
    const isUntouched = !isMountain && choice.text === undefined;
    if (keyring.text && (inscription.length < keyring.text.min || isUntouched)) {
      setIsTextMissing(true);
      input.current?.focus({ preventScroll: window.matchMedia(PHONE).matches });
      scrollToField("start");
      return;
    }
    const picture = await stage.current?.snapshot(product.name).catch(() => null);
    const details: OrderRow[] = [];
    if (isMountain) details.push({ label: "Гора", value: peak.name });
    if (keyring.text) details.push({ label: keyring.text.label, value: inscription || NO_TEXT });
    if (keyring.colors.length > 1) details.push({ label: "Цвет", value: color.label.toLowerCase() });
    order.open({
      product: keyring.slug,
      when: product.when,
      inscription: inscription || NO_TEXT,
      details,
      files: picture ? [new File([picture], `${keyring.slug}.jpg`, { type: "image/jpeg" })] : [],
    });
  };

  const select = (next: KeyringId) => {
    setId(next);
    setIsTextMissing(false);
  };

  const onTabKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (keyrings.indexOf(keyring) + step + keyrings.length) % keyrings.length;
    select(keyrings[next].id);
    event.currentTarget.querySelectorAll<HTMLElement>("[role=tab]")[next]?.focus();
  };

  const tabPanel = only
    ? {}
    : { role: "tabpanel", id: "keyring-panel", "aria-labelledby": `keyring-tab-${id}` };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-x-[clamp(2rem,5vw,5rem)] gap-y-5 [overflow-anchor:none] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:grid-rows-[auto_1fr]">
      <div className="md:col-start-1 md:row-start-1">{children}</div>

      <div className="max-md:contents md:sticky md:top-[calc(var(--header-h)+1.5rem)] md:z-20 md:col-start-2 md:row-span-2 md:row-start-1">
        <KeyringStage
          ref={stage}
          keyring={keyring}
          state={state}
          className={cn(
            isTyping ? "h-[30svh] min-h-[180px]" : "h-[min(46svh,100vw)] min-h-[300px]",
            "max-md:sticky max-md:top-(--header-h) max-md:z-20 max-md:-mx-[var(--margin)] md:h-[min(78svh-var(--header-h),680px)] md:min-h-[300px] md:rounded-tile",
          )}
        />
        {!only && (
          <div className="min-w-0 max-md:-mt-4 md:pt-1">
            <div className="br-tabs" role="tablist" aria-label="Брелоки" onKeyDown={onTabKey}>
              {keyrings.map(({ id: tab, tab: label }) => (
                <button
                  key={tab}
                  id={`keyring-tab-${tab}`}
                  type="button"
                  role="tab"
                  className="br-tab"
                  aria-selected={tab === id}
                  aria-controls="keyring-panel"
                  tabIndex={tab === id ? 0 : -1}
                  onClick={() => select(tab)}
                >
                  <Image src={posterOf(tab)} alt="" width={152} height={152} sizes="76px" draggable={false} />
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="md:col-start-1 md:row-start-2">
        <div className="grid gap-7" {...tabPanel}>
          <div className="grid gap-2">
            {!only && <h2 className="t-3 m-0">{product.name}</h2>}
            <p className="m-0 max-w-[40ch] text-ink-2">{keyring.line}</p>
          </div>
          {isMountain && (
            <div className="grid gap-3">
              <span className="micro" id="keyring-peak">
                Вершина
              </span>
              <div className="chips" role="group" aria-labelledby="keyring-peak">
                {peaks.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="chip"
                    aria-pressed={item === peak}
                    onClick={() => choose({ place: item.id })}
                  >
                    {item.chip ?? item.short}
                  </button>
                ))}
              </div>
              <p className="micro m-0">
                Другая вершина или свой маршрут тоже можно: пришлите в чат.
              </p>
            </div>
          )}
          {keyring.text && (
            <div
              ref={field}
              className="field max-w-[320px] max-md:scroll-mt-[calc(max(30svh,180px)+20px)]"
            >
              <label htmlFor="keyring-text">{keyring.text.label}</label>
              <input
                ref={input}
                id="keyring-text"
                value={choice.text ?? (isMountain ? sample : "")}
                placeholder={isMountain ? "Без надписи" : `Например, ${sample}`}
                maxLength={keyring.text.max}
                autoComplete="off"
                autoCapitalize="characters"
                enterKeyHint="done"
                aria-invalid={isTextMissing || undefined}
                aria-describedby="keyring-text-hint"
                onFocus={() => {
                  window.clearTimeout(typingTimer.current);
                  setIsTyping(true);
                  scrollToField("nearest");
                }}
                onBlur={() => {
                  window.clearTimeout(typingTimer.current);
                  typingTimer.current = window.setTimeout(() => setIsTyping(false), GROW_BACK_MS);
                }}
                onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
                onChange={(event) => {
                  const typed = keyring.text?.clean(event.target.value).slice(0, keyring.text.max) ?? "";
                  setIsTextMissing(false);
                  // An empty mountain is a choice; elsewhere the sample comes back.
                  choose({ text: typed || (isMountain ? "" : undefined) });
                }}
              />
              <span id="keyring-text-hint" className={isTextMissing ? "field-error" : "field-hint"}>
                {isTextMissing ? keyring.text.missing : keyring.text.hint}
              </span>
            </div>
          )}
          {keyring.colors.length > 1 && (
            <div className="grid gap-3">
              <span className="micro">
                Цвет: <span className="text-ink">{color.label.toLowerCase()}</span>
              </span>
              <div className="br-colors" role="radiogroup" aria-label="Цвет" onKeyDown={moveRadioWithArrows}>
                {keyring.colors.map(({ id: colorId, label, main, accent }) => (
                  <button
                    key={colorId}
                    type="button"
                    role="radio"
                    className="br-color"
                    aria-checked={colorId === color.id}
                    tabIndex={colorId === color.id ? 0 : -1}
                    aria-label={label}
                    title={label}
                    onClick={() => choose({ color: colorId })}
                  >
                    <span
                      style={{
                        background:
                          main === accent ? main : `linear-gradient(135deg, ${main} 50%, ${accent} 50%)`,
                      }}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="grid justify-items-start gap-4">
            <PriceLine product={product} className="text-[1.25rem]" />
            <button
              type="button"
              className="btn hidden md:inline-flex"
              onClick={openOrder}
              aria-haspopup="dialog"
            >
              Заказать такой
            </button>
            <p className="micro m-0 max-w-[44ch]">
              Это 3D-модель, собранная из файлов печати. Оттенок и звук на экране примерные. Картинку с вашим
              вариантом покажем до печати.
            </p>
          </div>
        </div>
      </div>

      <BottomBar product={product} label="Заказать такой" onAction={openOrder} when={product.when} />
    </div>
  );
}
