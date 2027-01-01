"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  type BudgetId,
  budgetIds,
  budgets,
  type GiftQuery,
  hobbies,
  type HobbyId,
  MAX_HOBBIES,
} from "../data/gift-answers";
import {
  occasionChips,
  occasionDate,
  type OccasionId,
  type RecipientId,
  recipients,
  recipientsFor,
} from "../data/occasions";
import { DateField } from "../date-field";
import { formatDays, plural, toIso } from "../lib/dates";
import { countGifts, hobbiesFor } from "../lib/match-gifts";

const starts: { label: string; query: GiftQuery }[] = [
  {
    label: "На день рождения маме, до 12\u00a0000 ₸",
    query: { who: "mom", loves: [], when: "birthday", budget: "b12" },
  },
  { label: "Тому, кто ходит в горы", query: { who: "partner", loves: ["trail"], budget: "any" } },
  {
    label: "На день рождения руководителю, до 25\u00a0000 ₸",
    query: { who: "colleague", loves: [], when: "birthday", budget: "b25" },
  },
  { label: "Ребёнку, который копит медали", query: { who: "kid", loves: ["kidsport"], budget: "b12" } },
];

const SKIP = "link justify-self-start py-2 text-[0.9375rem]";

export interface QuestionProps {
  query: GiftQuery;
  today: Date | null;
  /** What the button after the question says: the next one, or the results. */
  nextLabel: string;
  skipLabel: string;
  onNext: () => void;
}

interface ChipProps {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}

function Chip({ pressed, onClick, children }: ChipProps) {
  return (
    <button type="button" className="chip pod-chip" aria-pressed={pressed} onClick={onClick}>
      {children}
    </button>
  );
}

interface OccasionQuestionProps extends QuestionProps {
  onPick: (id: OccasionId) => void;
  onDay: (iso: string) => void;
  onStart: (query: GiftQuery) => void;
  /** Ready-made answers, until the first one is given. */
  showStarts: boolean;
}

export function OccasionQuestion({
  query,
  today,
  nextLabel,
  skipLabel,
  onNext,
  onPick,
  onDay,
  onStart,
  showStarts,
}: OccasionQuestionProps) {
  const { when, by } = query;
  const asksForDay = !!today && (when ? when !== "justso" && !occasionDate(when, today) : !!by);
  return (
    <>
      <div className="chips" role="group" aria-label="Повод">
        {today &&
          occasionChips(today).map(({ id, label, days }) => (
            <Chip key={id} pressed={when === id} onClick={() => onPick(id)}>
              {label}
              {days !== null && (
                <span className="num opacity-60">{days === 0 ? "сегодня" : formatDays(days)}</span>
              )}
            </Chip>
          ))}
      </div>
      {asksForDay && (
        <div className="grid max-w-[300px] justify-items-start gap-2">
          <div className="field w-full">
            <label htmlFor="gift-day">К какому дню? Можно пропустить</label>
            <DateField
              id="gift-day"
              className="datefield-mid"
              min={toIso(today)}
              value={by ?? ""}
              onChange={onDay}
            />
          </div>
          {by && (
            <button type="button" className="link text-[0.9375rem]" onClick={() => onDay("")}>
              Убрать день
            </button>
          )}
        </div>
      )}
      {when ? (
        <button
          type="button"
          id="finder-occasion-next"
          className="btn scroll-mb-28 justify-self-start"
          onClick={onNext}
        >
          {nextLabel}
        </button>
      ) : (
        <button type="button" className={SKIP} onClick={onNext}>
          {skipLabel}
        </button>
      )}
      {showStarts && (
        <div className="mt-3 grid gap-3">
          <p className="small">Или начните с готового:</p>
          <ul className="grid justify-items-start">
            {starts.map(({ label, query: start }) => (
              <li key={label}>
                <button type="button" className="link py-2.5 text-left" onClick={() => onStart(start)}>
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

interface PersonQuestionProps extends QuestionProps {
  onPick: (id: RecipientId) => void;
}

export function PersonQuestion({ query, skipLabel, onNext, onPick }: PersonQuestionProps) {
  return (
    <>
      <div className="chips" role="group" aria-label="Кому">
        {recipientsFor(query.when).map((id) => (
          <Chip key={id} pressed={query.who === id} onClick={() => onPick(id)}>
            {recipients[id]}
          </Chip>
        ))}
        <Link href="/kompaniyam" className="chip pod-chip">
          Команде или клиентам
        </Link>
      </div>
      {!query.who && (
        <button type="button" className={SKIP} onClick={onNext}>
          {skipLabel}
        </button>
      )}
    </>
  );
}

interface HobbyQuestionProps extends QuestionProps {
  onChange: (loves: HobbyId[]) => void;
}

export function HobbyQuestion({ query, nextLabel, skipLabel, onNext, onChange }: HobbyQuestionProps) {
  const { loves } = query;
  const options = hobbiesFor(query.who, query.when);
  const toggle = (id: HobbyId) =>
    onChange(loves.includes(id) ? loves.filter((other) => other !== id) : [...loves, id].slice(-MAX_HOBBIES));
  return (
    <>
      <div className="chips" role="group" aria-label="Увлечения">
        {options.map((id) => (
          <Chip key={id} pressed={loves.includes(id)} onClick={() => toggle(id)}>
            {hobbies[id].label}
          </Chip>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-5">
        <button type="button" className={loves.length ? "btn" : SKIP} onClick={onNext}>
          {loves.length ? nextLabel : skipLabel}
        </button>
        <span className="small">
          {options.length > MAX_HOBBIES && "Можно до трёх. "}Здесь то, под что у нас есть вещь.
        </span>
      </div>
    </>
  );
}

interface BudgetQuestionProps extends QuestionProps {
  onPick: (id: BudgetId) => void;
}

export function BudgetQuestion({ query, today, skipLabel, onNext, onPick }: BudgetQuestionProps) {
  return (
    <>
      <div className="chips" role="group" aria-label="Бюджет">
        {budgetIds.map((id) => {
          const count = today ? countGifts({ ...query, budget: id }, today) : 0;
          return (
            <Chip key={id} pressed={query.budget === id} onClick={() => onPick(id)}>
              {budgets[id].label}
              {id !== "any" && (
                <span
                  className="num opacity-60"
                  aria-label={`${count} ${plural(count, "подарок", "подарка", "подарков")}`}
                >
                  {count}
                </span>
              )}
            </Chip>
          );
        })}
      </div>
      {!query.budget && (
        <button type="button" className={SKIP} onClick={onNext}>
          {skipLabel}
        </button>
      )}
    </>
  );
}
