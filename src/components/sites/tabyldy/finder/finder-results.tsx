"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";
import { budgets, type GiftQuery, giftSearch, queryInWords } from "../data/gift-answers";
import { FoundMark } from "../found-mark";
import { formatDay, plural } from "../lib/dates";
import { whatsappWith } from "../lib/links";
import { type GiftResults, matchGifts } from "../lib/match-gifts";
import { BestGift, GiftGrid, matchPrice } from "./gift-cards";

const GRID = 6;
/** Below this many the whole list shows at once. */
const SHOW_ALL_UP_TO = 8;
const LATE_SHOWN = 3;
const COPIED_MS = 2400;

const things = (count: number) => plural(count, "вещь", "вещи", "вещей");
/** The day and the month stay on one line. */
const shortDay = (date: Date) => formatDay(date).replace(" ", "\u00a0");

interface NothingInTimeProps {
  query: GiftQuery;
  due: Date;
  hasUnsure: boolean;
  /** How many could be ready with any budget. */
  withAnyBudget: number;
  onAnyBudget: () => void;
}

function NothingInTime({ query, due, hasUnsure, withAnyBudget, onAnyBudget }: NothingInTimeProps) {
  const lead = withAnyBudget > 0 && query.budget ? `${budgets[query.budget].say} к` : "К";
  let advice =
    "Подарите сертификат на сумму: пришлём в день оплаты, пн–сб. А вещь сделаем после праздника вместе с тем, кому дарите.";
  if (hasUnsure) {
    advice =
      "Сертификат на сумму пришлём в день оплаты, пн–сб. Ещё несколько вещей под вопросом, срок скажем в чате.";
  }
  if (withAnyBudget > 0) {
    advice = `При другом бюджете успеем ${withAnyBudget}\u00a0${things(withAnyBudget)}. Сертификат на сумму пришлём в день оплаты, пн–сб.`;
  }
  return (
    <>
      <h2 className="t-2 max-w-[22ch]">
        {lead}&nbsp;{shortDay(due)}{" "}
        {hasUnsure ? "точно успеем только сертификат." : "напечатать не успеем."}
      </h2>
      <p className="lead max-w-[46ch]">{advice}</p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        {withAnyBudget > 0 && (
          <button type="button" className="btn" onClick={onAnyBudget}>
            Показать при любом бюджете
          </button>
        )}
        <Link href="/podarki/sertifikat" className={withAnyBudget > 0 ? "link" : "btn"}>
          Посмотреть сертификат
        </Link>
      </div>
    </>
  );
}

function NothingAtThisPrice({ query, onAnyBudget }: { query: GiftQuery; onAnyBudget: () => void }) {
  const { budget = "any" } = query;
  return (
    <>
      <h2 className="t-2 max-w-[22ch]">
        {budget === "b50plus" ? "Дороже 50\u00a0000 ₸" : budgets[budget].say} сюда ничего не подходит.
      </h2>
      <button type="button" className="btn" onClick={onAnyBudget}>
        Показать при любом бюджете
      </button>
    </>
  );
}

function Block({ title, text, children }: { title: string; text?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <h2 className="t-3 max-w-[30ch]">{title}</h2>
        {text && <p className="text-ink-2">{text}</p>}
      </div>
      {children}
    </div>
  );
}

function ShareAnswers({ query, message }: { query: GiftQuery; message: string }) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = `${window.location.origin}/podbor?${giftSearch(query)}`;
    const isPhone = window.matchMedia("(pointer: coarse)").matches;
    try {
      if (isPhone && "share" in navigator) {
        await navigator.share({ text: `${message} Что выбрать?`, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      // The visitor closed the share sheet, or the browser gave no access to the clipboard.
    }
  };

  return (
    <button type="button" className="link" onClick={share}>
      <span aria-live="polite">{copied ? "Ссылка скопирована" : "Отправить подборку"}</span>
    </button>
  );
}

interface FinderResultsProps {
  query: GiftQuery;
  results: GiftResults;
  today: Date | null;
  /** A question is still open above the results. */
  isAsking: boolean;
  /** Knowing a hobby would add gifts, and it can be asked. */
  canAskHobby: boolean;
  onAskHobby: () => void;
  onAnyBudget: () => void;
}

export function FinderResults({
  query,
  results,
  today,
  isAsking,
  canAskHobby,
  onAskHobby,
  onAnyBudget,
}: FinderResultsProps) {
  const [expanded, setExpanded] = useState(false);
  const { list, over, late, unsure, hobby, certificate, due } = results;
  const [best, ...others] = list;
  const shown = expanded || others.length <= SHOW_ALL_UP_TO ? others : others.slice(0, GRID);
  const message = queryInWords(query, due);
  const chat = whatsappWith(`Здравствуйте! ${message} Что посоветуете?`);
  const withAnyBudget =
    !best && query.budget && query.budget !== "any"
      ? matchGifts({ ...query, budget: "any" }, today).list.length
      : 0;

  let summary = `${plural(list.length, "Подходит", "Подходят", "Подходит")} ${list.length} ${things(list.length)}. Начните с этой.`;
  if (list.length === 1) summary = "Подходит одна вещь.";
  if (isAsking) summary = `Уже подходит: ${list.length}.`;

  return (
    <div className="grid gap-12 md:gap-16">
      {best ? (
        <>
          <div className="grid gap-2" aria-live="polite">
            {!isAsking && <FoundMark word="Нашлось" size="medium" />}
            <p className="t-3">{summary}</p>
          </div>
          <BestGift key={best.product.slug} match={best} due={due} />
          {shown.length > 0 && (
            <div className="grid gap-8">
              <GiftGrid matches={shown} due={due} />
              {others.length > shown.length && (
                <button type="button" className="btn btn-2 w-fit" onClick={() => setExpanded(true)}>
                  Показать ещё {others.length - shown.length}
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="grid justify-items-start gap-5" aria-live="polite">
          {due && (unsure.length > 0 || late.length > 0) ? (
            <NothingInTime
              query={query}
              due={due}
              hasUnsure={unsure.length > 0}
              withAnyBudget={withAnyBudget}
              onAnyBudget={onAnyBudget}
            />
          ) : (
            <NothingAtThisPrice query={query} onAnyBudget={onAnyBudget} />
          )}
        </div>
      )}

      {due && unsure.length > 0 && (
        <Block
          title="Срок уточним"
          text={
            <>
              Нужно к {shortDay(due)}?{" "}
              <a className="link text-ink" href={chat} target="_blank" rel="noreferrer">
                Спросите в WhatsApp
              </a>
              , скажем, успеем ли.
            </>
          }
        >
          <GiftGrid matches={unsure.slice(0, GRID)} due={null} />
        </Block>
      )}
      {hobby.length > 0 && !isAsking && canAskHobby && (
        <Block
          title="Если знаете увлечение"
          text={
            <>
              Эти вещи дарят тем, кто бегает, ходит в горы или любит свою машину.{" "}
              <button type="button" className="link text-ink" onClick={onAskHobby}>
                Добавить увлечение
              </button>
            </>
          }
        >
          <GiftGrid matches={hobby.slice(0, GRID)} due={due} />
        </Block>
      )}
      {over.length > 0 && (
        <Block title="Чуть дороже">
          <GiftGrid matches={over} due={due} />
        </Block>
      )}
      {due && late.length > 0 && (
        <Block
          title={best ? `К\u00a0${shortDay(due)} не успеем, но сделаем позже` : "Эти вещи сделаем позже"}
        >
          <GiftGrid matches={late.slice(0, best ? LATE_SHOWN : GRID)} due={null} />
        </Block>
      )}

      <div className="pod-end">
        {best && certificate && (
          <div className="grid content-start justify-items-start gap-2">
            <h2 className="t-3">Не уверены в выборе?</h2>
            <p className="text-ink-2">
              Сертификат на сумму пришлём в день оплаты, пн–сб. Вещь выбирает тот, кому дарите.
            </p>
            <Link href="/podarki/sertifikat" className="link">
              Сертификат, {matchPrice(certificate)}
            </Link>
          </div>
        )}
        <div className="grid content-start justify-items-start gap-2">
          <h2 className="t-3">Нужен совет?</h2>
          <p className="text-ink-2">Ответы уже в сообщении, останется отправить.</p>
          <a className="link" href={chat} target="_blank" rel="noreferrer">
            Спросить в WhatsApp
          </a>
        </div>
        <div className="grid content-start justify-items-start gap-2">
          <h2 className="t-3">Дарите вместе?</h2>
          <p className="text-ink-2">Отправьте эту подборку, откроется с теми же ответами.</p>
          <ShareAnswers query={query} message={message} />
        </div>
      </div>
    </div>
  );
}
