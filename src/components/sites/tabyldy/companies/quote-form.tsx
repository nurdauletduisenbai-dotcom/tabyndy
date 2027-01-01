"use client";

import { type ChangeEvent, type MouseEvent, useState } from "react";
import { ChatMessage } from "../chat-message";
import { DateField } from "../date-field";
import { formatDay, parseIso, toIso } from "../lib/dates";
import { asSentence } from "../lib/typography";
import { useToday } from "../lib/use-today";
import { MIN_BATCH, needs as allNeeds, UNDECIDED } from "./company-data";
import { type StudioRequest, useStudioRequest } from "./studio-request";

interface Answers {
  idea: string;
  needs: string[];
  quantity: string;
  by: string;
  company: string;
  comment: string;
  /** What the studio added: colour, logo. */
  studio: string;
}

const empty: Answers = { idea: "", needs: [], quantity: "", by: "", company: "", comment: "", studio: "" };

/** Adds the idea from the studio to what is typed already, or replaces the one it sent before. */
function mergeRequest(answers: Answers, request: StudioRequest, previous: StudioRequest | null): Answers {
  const typed = answers.idea.trim();
  let { idea } = answers;
  if (request.idea && !typed.includes(request.idea)) {
    idea = typed && typed !== previous?.idea ? `${asSentence(typed)} ${request.idea}` : request.idea;
  }
  return {
    ...answers,
    idea,
    quantity: request.quantity ? String(request.quantity) : answers.quantity,
    company: request.company || answers.company,
    studio: request.note,
  };
}

function composeMessage({ idea, needs, quantity, by, company, comment, studio }: Answers) {
  const count = parseInt(quantity, 10);
  const decided = needs.filter((need) => need !== UNDECIDED);
  const date = parseIso(by);
  return [
    "Здравствуйте! Пишу со страницы для компаний.",
    idea.trim() && `Хотим напечатать: ${asSentence(idea)}`,
    decided.length > 0 && `${idea.trim() ? "Ещё нужно" : "Нужно"}: ${decided.join(", ").toLowerCase()}.`,
    needs.includes(UNDECIDED) && "Нужны ваши идеи.",
    count > 0 && `Тираж: ${count} шт.`,
    date && `Срок: к ${formatDay(date)}.`,
    company.trim() && `Компания: ${asSentence(company)}`,
    studio.trim(),
    comment.trim() && asSentence(comment),
    "Посчитайте, пожалуйста, цену и дату.",
  ]
    .filter(Boolean)
    .join(" ");
}

/** The request for a company order; it is written as a chat message and never sent to the site. */
export function QuoteForm() {
  const today = useToday();
  const request = useStudioRequest();
  const [answers, setAnswers] = useState(empty);
  const [merged, setMerged] = useState<StudioRequest | null>(null);
  const [isChecked, setIsChecked] = useState(false);

  if (request && request !== merged) {
    setMerged(request);
    setAnswers(mergeRequest(answers, request, merged));
  }

  const { idea, needs, quantity, by, company, comment, studio } = answers;
  const isEmpty = !idea.trim() && !needs.length;
  const isIdeaMissing = isChecked && isEmpty;
  const count = parseInt(quantity, 10);
  const isSmallBatch = count > 0 && count < MIN_BATCH;

  const set =
    (field: "idea" | "quantity" | "company" | "comment") =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setAnswers({ ...answers, [field]: event.target.value });

  const toggleNeed = (need: string) =>
    setAnswers({
      ...answers,
      needs: needs.includes(need) ? needs.filter((item) => item !== need) : [...needs, need],
    });

  const onSend = (event: MouseEvent) => {
    if (!isEmpty) return;
    event.preventDefault();
    setIsChecked(true);
    document.getElementById("quote-idea")?.focus();
  };

  return (
    <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-[clamp(2rem,5vw,5rem)]">
      <div className="grid min-w-0 content-start gap-7">
        <div className="field">
          <label htmlFor="quote-idea">Что напечатать</label>
          <textarea
            id="quote-idea"
            rows={2}
            maxLength={400}
            value={idea}
            placeholder="Что угодно: фигурки всей команды, степлер-крокодил, макет цеха"
            aria-invalid={isIdeaMissing || undefined}
            aria-describedby={isIdeaMissing ? "quote-idea-error" : undefined}
            onChange={set("idea")}
          />
          {isIdeaMissing && (
            <span id="quote-idea-error" className="field-error">
              Напишите, что нужно, или отметьте ниже. Ещё не решили? Отметьте «{UNDECIDED}».
            </span>
          )}
        </div>
        <fieldset className="m-0 grid gap-3 border-0 p-0">
          <legend className="micro mb-3 p-0">Или отметьте</legend>
          <div className="chips">
            {allNeeds.map((need) => (
              <button
                key={need}
                type="button"
                className="chip"
                aria-pressed={needs.includes(need)}
                onClick={() => toggleNeed(need)}
              >
                {need}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid items-start gap-7 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-6">
          <div className="field">
            <label htmlFor="quote-quantity">Сколько штук</label>
            <input
              id="quote-quantity"
              type="number"
              inputMode="numeric"
              min={1}
              value={quantity}
              placeholder="300"
              aria-describedby={isSmallBatch ? "quote-quantity-hint" : undefined}
              onChange={set("quantity")}
            />
            {isSmallBatch && (
              <span id="quote-quantity-hint" className="field-hint">
                Партия начинается от {MIN_BATCH} шт. Одну вещь тоже сделаем, цену посчитаем отдельно.
              </span>
            )}
          </div>
          <div className="field">
            <label htmlFor="quote-by">Нужно к</label>
            <DateField
              id="quote-by"
              className="datefield-end"
              value={by}
              min={today ? toIso(today) : undefined}
              onChange={(date) => setAnswers({ ...answers, by: date })}
            />
          </div>
        </div>
        <div className="field">
          <label htmlFor="quote-company">Компания, если хотите</label>
          <input
            id="quote-company"
            maxLength={120}
            value={company}
            placeholder="Название или отдел"
            autoComplete="organization"
            onChange={set("company")}
          />
        </div>
        <div className="field">
          <label htmlFor="quote-comment">Что ещё важно</label>
          <textarea
            id="quote-comment"
            rows={2}
            maxLength={600}
            value={comment}
            placeholder="Повод, бюджет на человека, цвета компании"
            onChange={set("comment")}
          />
          {studio && (
            <span className="field-hint">
              Из студии добавили: {studio}{" "}
              <button type="button" className="link" onClick={() => setAnswers({ ...answers, studio: "" })}>
                Убрать
              </button>
            </span>
          )}
        </div>
      </div>
      <ChatMessage
        text={composeMessage(answers)}
        before="Это сообщение уйдёт нам в чат. На сайте ничего не храним."
        after="Логотип и список имён пришлёте следующим сообщением. Макет и расчёт бесплатно."
        onSend={onSend}
      />
    </div>
  );
}
