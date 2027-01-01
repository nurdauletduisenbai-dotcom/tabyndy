"use client";

import { type ChangeEvent, type MouseEvent, useState } from "react";
import { ChatMessage } from "../chat-message";
import { DateField } from "../date-field";
import { formatDay, parseIso, toIso } from "../lib/dates";
import { useSearch, WithSearch } from "../lib/search";
import { asSentence } from "../lib/typography";
import { useToday } from "../lib/use-today";
import { FileDrop } from "../order/file-drop";

interface Topic {
  /** What the idea starts with. */
  start: string;
  hint: string;
}

/** Other pages link here with ?idea=… */
const topics = new Map<string, Topic>([
  ["upakovka", { start: "Упаковка для: ", hint: "Что упаковываем, размеры вещи, нужен ли логотип." }],
  ["lampa", { start: "Лампа для: ", hint: "Куда она встанет: дом, кафе, офис." }],
  ["kubiki", { start: "Набор из кубиков по фото: ", hint: "Дом, офис компании или логотип." }],
  ["detal", { start: "Деталь: ", hint: "Что это, размеры, сломанная вещь или новая." }],
]);

interface Answers {
  /** Null until edited, so the topic from the address can fill it in. */
  idea: string | null;
  quantity: string;
  by: string;
}

function composeMessage(idea: string, { quantity, by }: Answers, hasFiles: boolean) {
  const text = idea.trim();
  const topic = [...topics.values()].find(({ start }) => text.startsWith(start.trim()));
  const isUnfinished = !text || text === topic?.start.trim();
  const amount = quantity.trim();
  const date = parseIso(by);
  return [
    `Здравствуйте! Хочу вещь на заказ${topic ? "." : ":"} ${isUnfinished ? `${text} ...`.trim() : asSentence(text)}`,
    amount && `Количество: ${/^\d+$/.test(amount) ? `${amount} шт.` : asSentence(amount)}`,
    date && `Нужно к ${formatDay(date)}.`,
    hasFiles && "Файлы пришлю в чат.",
    "Жду грубый макет и цену.",
  ]
    .filter(Boolean)
    .join(" ");
}

/** Describes an idea in a chat message. Files stay with the visitor: this copy has nowhere to upload them. */
function Form({ topic }: { topic?: Topic }) {
  const today = useToday();
  const [answers, setAnswers] = useState<Answers>({ idea: null, quantity: "", by: "" });
  const [files, setFiles] = useState<File[]>([]);
  const [isChecked, setIsChecked] = useState(false);

  const idea = answers.idea ?? topic?.start ?? "";
  const isEmpty = !idea.trim() || idea.trim() === topic?.start.trim();
  const isIdeaMissing = isChecked && isEmpty;
  let ideaNote: string | undefined;
  if (isIdeaMissing) ideaNote = "brief-idea-error";
  else if (topic) ideaNote = "brief-idea-hint";

  const set =
    (field: "idea" | "quantity") => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setAnswers({ ...answers, [field]: event.target.value });

  const onSend = (event: MouseEvent) => {
    if (!isEmpty) return;
    event.preventDefault();
    setIsChecked(true);
    document.getElementById("brief-idea")?.focus();
  };

  return (
    <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-[clamp(2rem,5vw,5rem)]">
      <div className="grid content-start gap-7">
        <div className="field">
          <label htmlFor="brief-idea">Идея</label>
          <textarea
            id="brief-idea"
            rows={3}
            maxLength={600}
            value={idea}
            placeholder="Например: наш офис из кубиков, как на фото. Или подставка под две камеры, 10 × 15 см"
            aria-invalid={isIdeaMissing || undefined}
            aria-describedby={ideaNote}
            onChange={set("idea")}
          />
          {isIdeaMissing && (
            <span id="brief-idea-error" className="field-error">
              Напишите хотя бы одну фразу про идею. Остальное уточним в чате.
            </span>
          )}
          {topic && !isIdeaMissing && (
            <span id="brief-idea-hint" className="field-hint">
              {topic.hint}
            </span>
          )}
        </div>
        <div className="grid items-start gap-7 sm:grid-cols-2 sm:gap-6">
          <div className="field">
            <label htmlFor="brief-quantity">Сколько штук</label>
            <input
              id="brief-quantity"
              inputMode="numeric"
              maxLength={40}
              value={answers.quantity}
              placeholder="1"
              autoComplete="off"
              onChange={set("quantity")}
            />
          </div>
          <div className="field">
            <label htmlFor="brief-by">Нужно к</label>
            <DateField
              id="brief-by"
              className="datefield-end"
              value={answers.by}
              min={today ? toIso(today) : undefined}
              onChange={(by) => setAnswers({ ...answers, by })}
            />
          </div>
        </div>
        <div className="grid gap-2">
          <span className="micro">Фото, эскиз или логотип, если есть</span>
          <FileDrop files={files} accept="image/*,.pdf,.svg,.ai,.heic" onChange={setFiles} />
          <span className="micro" aria-live="polite">
            {files.length > 0 && "Файлы остаются у вас. Отправьте сообщение и пришлите их в чат."}
          </span>
        </div>
      </div>
      <ChatMessage
        text={composeMessage(idea, answers, files.length > 0)}
        before="Это сообщение уйдёт нам в чат. Имя и телефон на сайте не храним."
        after="В ответ бесплатно: грубый макет и цена."
        afterClassName="micro"
        onSend={onSend}
      />
    </div>
  );
}

function FormWithTopic() {
  return <Form topic={topics.get(useSearch().get("idea") ?? "")} />;
}

export function BriefForm() {
  return (
    <WithSearch>
      <FormWithTopic />
    </WithSearch>
  );
}
