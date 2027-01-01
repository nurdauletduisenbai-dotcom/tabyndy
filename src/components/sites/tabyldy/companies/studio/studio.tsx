"use client";

import { useReducedMotion } from "motion/react";
import {
  type CSSProperties, type DragEvent, type KeyboardEvent, type ReactNode,
  useCallback, useEffect, useRef, useState,
} from "react";
import { formatPrice } from "../../data/products";
import { moveRadioWithArrows } from "../../lib/radio-keys";
import { useSearch, WithSearch } from "../../lib/search";
import { batchPrice, nameTag } from "../company-data";
import { sendToForm } from "../studio-request";
import { answerIdea, examples, findIdeaById } from "./ideas";
import { type Mark, MarkError, traceImage } from "./mark";
import type { BodyColor } from "./things";
import { type StudioLook, useStudioScene } from "./use-studio-scene";

const COMPANY_MAX = 28;
const IDEA_MAX = 60;
const MAX_LOGO_BYTES = 12e6;
const HINT_INTERVAL_MS = 2600;
const COPIED_MS = 2500;

const quantities = [10, 30, 50, 100, 300, 500, 1000, 3000, 5000];
const DEFAULT_QUANTITY = 1;
/** Until a quantity is picked, a mixed batch shows one of each thing. */
const ONE_OF_EACH = 12;

const bodies: { id: BodyColor; label: string }[] = [
  { id: "white", label: "Белая" },
  { id: "black", label: "Чёрная" },
  { id: "grey", label: "Серая" },
];

const ideaHints = [
  "Фигурка директора",
  "Степлер с логотипом",
  "Макет завода",
  "Уточка в каске",
  "Подставка в форме юрты",
  "Шахматы вашей команды",
];

const logoProblems = {
  open: "Файл не открылся. Подойдёт SVG, PNG или JPG.",
  photo: "Похоже на фотографию. Нужен логотип на ровном фоне, лучше SVG или PNG.",
  empty: "Логотип слился с фоном. Попробуйте PNG без фона или SVG.",
};

const cleanText = (text: string, max: number) => text.replace(/[<>{}]/g, "").slice(0, max);
const formatCount = (count: number) => count.toLocaleString("ru-RU").replace(/\s/g, "\u00a0");

interface Setup {
  company: string;
  idea: string;
  /** Place in the list of quantities; undefined until picked. */
  quantity?: number;
  body?: BodyColor;
}

/** A link for colleagues carries the company (c), the idea (i or v) and the quantity (n). */
function parseSetup(params: URLSearchParams): Setup {
  const quantity = quantities.indexOf(Number(params.get("n")));
  return {
    company: cleanText(params.get("c") ?? "", COMPANY_MAX).trim(),
    idea: cleanText(params.get("i") ?? "", IDEA_MAX).trim() || findIdeaById(params.get("v"))?.label || "",
    quantity: quantity < 0 ? undefined : quantity,
  };
}

const setupAddress = ({ company, idea, count }: { company: string; idea: string; count: number }) =>
  new URLSearchParams({
    ...(company && { c: company }),
    ...(idea && { i: idea }),
    n: String(count),
  }).toString();

/** Ideas that take turns in the empty field. */
function useIdeaHint(isRunning: boolean) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % ideaHints.length),
      HINT_INTERVAL_MS,
    );
    return () => window.clearInterval(timer);
  }, [isRunning]);
  return ideaHints[index];
}

interface StageProps {
  look: StudioLook;
  still: boolean;
  onLogo: (file: File | undefined) => void;
}

/** The 3D stage; a picture stands in until it is ready. */
function Stage({ look, still, onLogo }: StageProps) {
  const root = useRef<HTMLDivElement>(null);
  const [isTurned, setIsTurned] = useState(false);
  const [isDraggedOver, setIsDraggedOver] = useState(false);
  const onTurn = useCallback(() => setIsTurned(true), []);
  const { isReady, hasFailed, turn } = useStudioScene(root, look, { still, onTurn });

  let hint = "Загружаем 3D";
  if (isReady) hint = "Потяните, чтобы повернуть";
  else if (hasFailed) hint = "3D не открылось, пришлите логотип в чат";

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    turn(event.key === "ArrowLeft" ? -0.3 : 0.3);
    setIsTurned(true);
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setIsDraggedOver(false);
    onLogo(event.dataTransfer.files[0]);
  };

  return (
    <div
      ref={root}
      className="b2b-stage"
      data-live={isReady || undefined}
      data-used={isTurned || undefined}
      role="group"
      aria-label="Превью вещей с логотипом в 3D. Стрелки влево и вправо поворачивают."
      tabIndex={isReady ? 0 : undefined}
      onKeyDown={onKeyDown}
      onDragOver={(event) => {
        event.preventDefault();
        setIsDraggedOver(true);
      }}
      onDragLeave={() => setIsDraggedOver(false)}
      onDrop={onDrop}
    >
      <picture>
        <source media="(max-width: 767px)" srcSet="/sites/tabyldy/img/b2b/studio-m.webp" />
        <img
          src="/sites/tabyldy/img/b2b/studio.webp"
          alt="Фигурка, степлер, уточка в каске, грузовик, макет здания и другие вещи с одним логотипом, превью"
          width={2000}
          height={740}
          fetchPriority="high"
          className="b2b-poster"
        />
      </picture>
      <span className="b2b-pill b2b-hint">{hint}</span>
      {isDraggedOver && <div className="b2b-drop">Отпустите логотип здесь</div>}
    </div>
  );
}

function StudioForm({ initial }: { initial: Setup }) {
  const still = useReducedMotion() ?? false;
  const [changes, setChanges] = useState<Partial<Setup>>({});
  const [logo, setLogo] = useState<{ name: string; mark: Mark } | null>(null);
  const [problem, setProblem] = useState("");
  const [isCopied, setIsCopied] = useState(false);
  const ideaInput = useRef<HTMLInputElement>(null);
  const logoInput = useRef<HTMLInputElement>(null);

  const setup = { ...initial, ...changes };
  const change = (next: Partial<Setup>) => setChanges((current) => ({ ...current, ...next }));
  const { idea } = setup;
  const company = setup.company.trim();
  const body = setup.body ?? "white";
  const quantity = setup.quantity ?? DEFAULT_QUANTITY;
  const count = quantities[quantity];
  const answer = answerIdea(idea);
  const wantedIdea = answer.kind === "refused" ? "" : idea.trim();
  const tagPrice = answer.item === "tag" ? batchPrice(nameTag.prices, count) : null;
  const hint = useIdeaHint(!still && !idea);

  const openLogo = async (file: File | undefined) => {
    if (!file) return;
    setProblem("");
    if (file.size > MAX_LOGO_BYTES) {
      setProblem("Файл больше 12 МБ. Пришлите его нам в чат.");
      return;
    }
    try {
      setLogo({ name: file.name, mark: await traceImage(file) });
    } catch (error) {
      setProblem(logoProblems[error instanceof MarkError ? error.problem : "open"]);
    }
  };

  const copyLink = async () => {
    const link = `${window.location.origin}/kompaniyam?${setupAddress({ company, idea: idea.trim(), count })}`;
    try {
      await navigator.clipboard.writeText(link);
      setIsCopied(true);
      window.setTimeout(() => setIsCopied(false), COPIED_MS);
    } catch {
      setProblem("Браузер не дал скопировать. Возьмите адрес страницы сверху.");
    }
  };

  const order = () =>
    sendToForm({
      idea: wantedIdea,
      quantity: setup.quantity === undefined ? undefined : count,
      company: logo ? "" : company,
      note: [
        setup.body && `Основа ${bodies.find(({ id }) => id === setup.body)?.label.toLowerCase()}.`,
        logo && "Логотип пришлю в чат.",
      ]
        .filter(Boolean)
        .join(" "),
    });

  let logoNote: ReactNode = "Пока здесь наш знак. Файл остаётся в вашем браузере.";
  if (problem) logoNote = <span className="text-route-text">{problem}</span>;
  else if (logo || company) logoNote = "Это превью. Файл остаётся в вашем браузере.";

  return (
    <div className="grid gap-5 md:gap-7">
      <Stage
        look={{
          company: setup.company,
          logo: logo?.mark ?? null,
          words: answer.kind === "other" ? idea.trim() : "Ваша идея",
          item: answer.item,
          body,
          quantity: answer.item === "mix" && setup.quantity === undefined ? ONE_OF_EACH : count,
        }}
        still={still}
        onLogo={openLogo}
      />

      <div className="grid gap-4">
        <div className="b2b-idea">
          <label htmlFor="studio-idea">Что напечатать?</label>
          <div className="b2b-idea-row">
            <input
              ref={ideaInput}
              id="studio-idea"
              value={idea}
              maxLength={IDEA_MAX}
              placeholder={hint}
              autoComplete="off"
              enterKeyHint="done"
              aria-describedby="studio-idea-note"
              onChange={(event) => change({ idea: cleanText(event.target.value, IDEA_MAX) })}
              onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
            />
            {idea && (
              <button
                type="button"
                className="link flex-none"
                onClick={() => {
                  change({ idea: "" });
                  ideaInput.current?.focus();
                }}
              >
                Очистить
              </button>
            )}
          </div>
        </div>
        <p id="studio-idea-note" className="m-0 text-ink-2" aria-live="polite">
          {answer.note}
        </p>
        <div className="b2b-scroll" role="group" aria-label="Примеры">
          {examples.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className="chip flex-none"
              aria-pressed={answer.item === id}
              onClick={() => change({ idea: answer.item === id ? "" : label })}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-7 md:grid-cols-12 md:gap-x-6 md:gap-y-8">
        <div className="grid content-start gap-3 md:col-span-4">
          <div className="field">
            <label htmlFor="studio-company">{logo ? "Ваш логотип" : "Название компании"}</label>
            {logo ? (
              <p className="b2b-file">
                <span className="truncate">{logo.name}</span>
                <button type="button" className="link flex-none" onClick={() => setLogo(null)}>
                  Убрать
                </button>
              </p>
            ) : (
              <input
                id="studio-company"
                value={setup.company}
                maxLength={COMPANY_MAX}
                placeholder="Впишите своё"
                autoComplete="organization"
                enterKeyHint="done"
                onChange={(event) => change({ company: cleanText(event.target.value, COMPANY_MAX) })}
              />
            )}
          </div>
          <div>
            <button type="button" className="btn btn-2 h-11 px-5" onClick={() => logoInput.current?.click()}>
              {logo ? "Другой логотип" : "Загрузить логотип"}
            </button>
            <input
              ref={logoInput}
              type="file"
              accept=".svg,image/svg+xml,image/png,image/jpeg,image/webp"
              className="sr-only"
              tabIndex={-1}
              aria-label="Файл логотипа"
              onChange={(event) => {
                void openLogo(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </div>
          <p className="micro m-0" role={problem ? "alert" : undefined}>
            {logoNote}
          </p>
        </div>

        <div className="grid min-w-0 content-start gap-4 md:col-span-3">
          <p className="micro m-0" id="studio-body-label">
            Цвет основы
          </p>
          <div
            className="flex items-center gap-3"
            role="radiogroup"
            aria-labelledby="studio-body-label"
            onKeyDown={moveRadioWithArrows}
          >
            {bodies.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={body === id}
                tabIndex={body === id ? 0 : -1}
                aria-label={label}
                title={label}
                className="b2b-dot"
                data-c={id}
                onClick={() => change({ body: id })}
              />
            ))}
          </div>
          <p className="micro m-0">Напечатаем в цветах вашей компании.</p>
        </div>

        <div className="grid content-start gap-4 md:col-span-5">
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <label htmlFor="studio-quantity" className="micro">
                Тираж
              </label>
              <output htmlFor="studio-quantity" className="t-3 num">
                {formatCount(count)} шт
              </output>
            </div>
            <input
              id="studio-quantity"
              type="range"
              className="b2b-range"
              min={0}
              max={quantities.length - 1}
              step={1}
              value={quantity}
              aria-valuetext={`${formatCount(count)} штук`}
              style={{ "--p": quantity / (quantities.length - 1) } as CSSProperties}
              onChange={(event) => change({ quantity: Number(event.target.value) })}
            />
          </div>
          <p className="m-0 min-h-[3em] text-ink-2">
            {tagPrice === null ? (
              "Цена зависит от вещи и размера. Посчитаем бесплатно и назовём дату."
            ) : (
              <>
                <b className="font-semibold text-ink">{formatPrice({ price: tagPrice })}</b> за штуку, с
                логотипом и именем. Это {formatPrice({ price: tagPrice * count })} за партию.
              </>
            )}
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <a className="btn" href="#zayavka" onClick={order}>
              {wantedIdea ? "Заказать это" : "Заказать свою идею"}
            </a>
            {!logo && (
              <button type="button" className="link text-[0.9375rem]" onClick={copyLink}>
                {isCopied ? "Скопировано" : "Ссылка для коллег"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StudioFromAddress() {
  const search = useSearch().toString();
  // Another link starts afresh.
  return <StudioForm key={search} initial={parseSetup(new URLSearchParams(search))} />;
}

/** The visitor's logo on printed things in 3D; the choice goes on to the request form. */
export function Studio() {
  return (
    <WithSearch>
      <StudioFromAddress />
    </WithSearch>
  );
}
