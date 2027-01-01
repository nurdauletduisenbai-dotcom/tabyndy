"use client";

import Link from "next/link";
import { type CSSProperties, Fragment, useEffect, useMemo, useRef, useState } from "react";
import { BottomBar } from "../bottom-bar";
import { type BudgetId, budgets, emptyQuery, type GiftQuery, hobbies } from "../data/gift-answers";
import {
  occasionDate,
  type OccasionId,
  occasions,
  type RecipientId,
  recipients,
  recipientsFor,
  upcomingOccasions,
} from "../data/occasions";
import { formatDay, parseIso, plural, toIso } from "../lib/dates";
import { dueDate, hobbiesFor, matchGifts } from "../lib/match-gifts";
import { useAnswer } from "../lib/stored-answers";
import { useToday } from "../lib/use-today";
import { FinderResults } from "./finder-results";
import { BudgetQuestion, HobbyQuestion, OccasionQuestion, PersonQuestion } from "./questions";
import { StepField } from "./step-field";
import { firstStep, isAnswered, type Step, stepsFor } from "./steps";
import { useQueryInAddress } from "./use-query-in-address";

/** Room kept above and below the open question when deciding whether to scroll to it. */
const CLEAR_TOP = 124;
const CLEAR_BOTTOM = 90;

const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

function hobbyQuestion(who?: RecipientId) {
  if (who === "self") return "Что любите?";
  return who === "couple" ? "Что они любят?" : "Что этот человек любит?";
}

function answerText(query: GiftQuery, step: Step, due: Date | null) {
  const { when, by, who, loves, budget } = query;
  if (step === "who") return who ? recipients[who] : "";
  if (step === "hobby") return loves.map((id) => hobbies[id].label).join(", ");
  if (step === "budget") return budget ? budgets[budget].label : "";
  const day = by && due ? `к\u00a0${formatDay(due).replace(" ", "\u00a0")}` : "";
  return [when && occasions[when].label, day].filter(Boolean).join(", ");
}

interface FinderStepsProps {
  query: GiftQuery;
  onQuery: (query: GiftQuery) => void;
}

function FinderSteps({ query, onQuery }: FinderStepsProps) {
  const today = useToday();
  const [, storeWho] = useAnswer("who");
  const [storedBy, storeBy] = useAnswer("by");
  const [, storeWhen] = useAnswer("when");
  const [open, setOpen] = useState<Step | null>(() => firstStep(query));
  /** Once the results were shown, an answer closes its question instead of asking the next one. */
  const [isReviewing, setIsReviewing] = useState(open === null);
  const [barPassed, setBarPassed] = useState(false);

  const panel = useRef<HTMLDivElement>(null);
  const question = useRef<HTMLHeadingElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const resultsTop = useRef<HTMLElement>(null);
  /** Where to move the focus after the open question changes. */
  const focusNext = useRef<"question" | "results" | null>(null);

  const steps = stepsFor(query);
  const answered = steps.filter((step) => isAnswered(query, step)).length;
  const results = useMemo(
    () => (answered || !open ? matchGifts(query, today) : null),
    [answered, open, query, today],
  );
  const count = results?.list.length ?? 0;
  const due = dueDate(query, today);
  const dueIso = due ? toIso(due) : "";
  const hasOccasion = !!today && !!(query.when || query.by);

  // The rest of the site speaks about the same day and occasion.
  useEffect(() => {
    if (!hasOccasion) return;
    storeBy(dueIso);
    storeWhen(query.when && query.when !== "justso" ? query.when : "");
  }, [hasOccasion, query.when, dueIso, storeBy, storeWhen]);

  const show = (step: Step | null, focus: "question" | "results" | null = "question") => {
    focusNext.current = focus;
    setOpen(step);
    if (!step) setIsReviewing(true);
  };

  const goOn = (from: Step, next: GiftQuery) => {
    // A new occasion may not suit the chosen person: ask again.
    if (from === "when" && query.who && !next.who) return show("who");
    if (isReviewing) return show(null, null);
    const order = stepsFor(next);
    const following = order.slice(order.indexOf(from) + 1).find((step) => !isAnswered(next, step));
    show(following ?? null, following ? "question" : "results");
  };

  const clear = (step: Step) => {
    if (step === "when") {
      storeBy("");
      storeWhen("");
      onQuery({ ...query, when: undefined, by: undefined });
    } else if (step === "who") {
      storeWho("");
      onQuery({ ...query, who: undefined });
    } else if (step === "hobby") {
      onQuery({ ...query, loves: [] });
    } else {
      onQuery({ ...query, budget: undefined });
    }
    document.getElementById(`finder-${step}`)?.focus({ preventScroll: true });
  };

  const pickOccasion = (id: OccasionId) => {
    if (!today) return;
    if (query.when === id) return clear("when");
    const holiday = occasionDate(id, today)?.date;
    const typed = parseIso(storedBy);
    const isHoliday = upcomingOccasions(today).some(({ date }) => toIso(date) === storedBy);
    const kept = typed && typed >= today && !isHoliday ? storedBy : undefined;
    const who = query.who && recipientsFor(id).includes(query.who) ? query.who : undefined;
    const possible = hobbiesFor(who, id);
    const next: GiftQuery = {
      ...query,
      when: id,
      who,
      loves: query.loves.filter((hobby) => possible.includes(hobby)),
      by: holiday || id === "justso" ? undefined : (query.by ?? kept),
    };
    if (!who) storeWho("");
    onQuery(next);
    if (holiday) storeBy(toIso(holiday));
    if (holiday || id === "justso" || (query.who && !who)) return goOn("when", next);
    // The day can be typed here, so the question stays open: bring its button into view.
    window.requestAnimationFrame(() =>
      document
        .getElementById("finder-occasion-next")
        ?.scrollIntoView({ behavior: scrollBehavior(), block: "nearest" }),
    );
  };

  const pickDay = (iso: string) => {
    storeBy(iso);
    onQuery({ ...query, by: iso || undefined });
  };

  const pickPerson = (id: RecipientId) => {
    if (query.who === id) return clear("who");
    const possible = hobbiesFor(id, query.when);
    const next = { ...query, who: id, loves: query.loves.filter((hobby) => possible.includes(hobby)) };
    storeWho(id);
    onQuery(next);
    goOn("who", next);
  };

  const pickBudget = (id: BudgetId) => {
    if (query.budget === id) return clear("budget");
    const next = { ...query, budget: id };
    onQuery(next);
    goOn("budget", next);
  };

  const start = (next: GiftQuery) => {
    onQuery(next);
    storeWho(next.who ?? "");
    storeBy("");
    storeWhen(next.when ?? "");
    show(null);
  };

  const reset = () => {
    onQuery(emptyQuery);
    storeBy("");
    storeWhen("");
    storeWho("");
    show("when");
    setIsReviewing(false);
  };

  useEffect(() => {
    const target = focusNext.current;
    focusNext.current = null;
    if (!target) return;
    if (open) {
      question.current?.focus({ preventScroll: true });
      const box = panel.current?.getBoundingClientRect();
      if (box && (box.top < CLEAR_TOP || box.bottom > window.innerHeight - CLEAR_BOTTOM)) {
        document
          .getElementById(`finder-${open}`)
          ?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
      }
    } else if (target === "results") {
      resultsTop.current?.focus({ preventScroll: true });
      resultsTop.current?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
    }
  }, [open]);

  useEffect(() => {
    if (!bar.current) return;
    const observer = new IntersectionObserver(([entry]) =>
      setBarPassed(!entry.isIntersecting && entry.boundingClientRect.top < 0),
    );
    observer.observe(bar.current);
    return () => observer.disconnect();
  }, []);

  const hasMore =
    !!open &&
    !isReviewing &&
    steps.slice(steps.indexOf(open) + 1).some((step) => !isAnswered(query, step));
  let skipLabel = "Показать подарки";
  if (open === "hobby" && !isReviewing) skipLabel = "Другое или не знаю";
  else if (hasMore) skipLabel = "Пропустить";
  else if (isReviewing) skipLabel = "Закрыть";
  const common = { query, today, skipLabel, onNext: () => open && goOn(open, query) };
  const doneLabel = hasMore ? "Дальше" : "Готово";

  const titles: Record<Step, string> = {
    when: "Какой повод?",
    who: "Кому?",
    hobby: hobbyQuestion(query.who),
    budget: "Сколько потратить?",
  };
  const panels: Record<Step, React.ReactNode> = {
    when: (
      <OccasionQuestion
        {...common}
        nextLabel={doneLabel}
        showStarts={!answered}
        onPick={pickOccasion}
        onDay={pickDay}
        onStart={start}
      />
    ),
    who: <PersonQuestion {...common} nextLabel={doneLabel} onPick={pickPerson} />,
    hobby: (
      <HobbyQuestion
        {...common}
        nextLabel={hasMore || isReviewing ? doneLabel : "Показать подарки"}
        onChange={(loves) => onQuery({ ...query, loves })}
      />
    ),
    budget: <BudgetQuestion {...common} nextLabel={doneLabel} onPick={pickBudget} />,
  };

  return (
    <>
      <div ref={bar} className="pod-bar" data-stick={!open || undefined}>
        <div className="wrap">
          <div
            className="pod-fields"
            role="group"
            aria-label="Ответы"
            style={{ "--n": steps.length } as CSSProperties}
          >
            <span
              className="pod-way"
              aria-hidden
              style={{ "--k": answered / steps.length } as CSSProperties}
            />
            {steps.map((step) => (
              <Fragment key={step}>
                <StepField
                  step={step}
                  value={answerText(query, step, due)}
                  isOpen={open === step}
                  onToggle={() => (open === step ? show(null, null) : show(step))}
                  onClear={() => clear(step)}
                />
                {open === step && (
                  <div ref={panel} className="pod-panel">
                    <h2 ref={question} tabIndex={-1} className="t-3 outline-none">
                      {titles[step]}
                    </h2>
                    {panels[step]}
                  </div>
                )}
              </Fragment>
            ))}
          </div>
          {answered > 0 && (
            <button type="button" className="link pod-reset" onClick={reset}>
              Сбросить всё
            </button>
          )}
        </div>
      </div>
      <section
        ref={resultsTop}
        tabIndex={-1}
        className="wrap scroll-mt-4 pt-8 pb-20 outline-none md:scroll-mt-24 md:pt-14 md:pb-28"
        aria-label="Подарки"
      >
        {results ? (
          <FinderResults
            query={query}
            results={results}
            today={today}
            isAsking={!!open}
            canAskHobby={steps.includes("hobby")}
            onAskHobby={() => show("hobby")}
            onAnyBudget={() => onQuery({ ...query, budget: "any" })}
          />
        ) : (
          <p className="text-ink-2">
            Хотите просто посмотреть?{" "}
            <Link href="/podarki" className="link text-ink">
              Все подарки
            </Link>
          </p>
        )}
      </section>
      {open && count > 0 && (
        <BottomBar
          label={`Показать ${count} ${plural(count, "подарок", "подарка", "подарков")}`}
          onAction={() => show(null, "results")}
        />
      )}
      {!open && barPassed && (
        <BottomBar
          label="Изменить ответы"
          onAction={() => bar.current?.scrollIntoView({ behavior: scrollBehavior(), block: "start" })}
        />
      )}
    </>
  );
}

/** Occasion, person, hobby and budget, one question at a time, with the gifts that fit below. */
export function GiftFinder() {
  const { query, setQuery, visit } = useQueryInAddress();
  return <FinderSteps key={visit} query={query} onQuery={setQuery} />;
}
