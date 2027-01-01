"use client";

import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { formatDay, parseIso, toIso } from "./lib/dates";
import { useToday } from "./lib/use-today";

const MONTHS = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
];
const WEEKDAYS = ["пн", "вт", "ср", "чт", "пт", "сб", "вс"];

/** 2027-01-21 → 21.01.2027, empty for anything that is not a real day. */
const toDotted = (iso: string) => (parseIso(iso) ? iso.split("-").reverse().join(".") : "");

function toIsoText(dotted: string) {
  const match = dotted.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  return match ? `${match[3]}-${match[2].padStart(2, "0")}-${match[1].padStart(2, "0")}` : "";
}

/** Splits typed digits into дд.мм.гггг. `atEnd`: the visitor is typing at the end, so finished parts get their dot. */
function withDots(text: string, atEnd: boolean) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(text.trim())) return text.trim().split("-").reverse().join(".");
  const typed = text.replace(/\D+/g, ".").replace(/^\./, "").split(".");
  const parts: string[] = [];
  typed.forEach((digits, index) => {
    const isLast = index === typed.length - 1;
    let rest = digits;
    do {
      if (parts.length === 3) return;
      const size = parts.length === 2 ? 4 : 2;
      const part = rest.slice(0, size);
      parts.push(atEnd && !isLast && part.length === 1 ? `0${part}` : part);
      rest = rest.slice(size);
    } while (isLast && rest);
  });
  if (atEnd && parts.length < 3 && parts[parts.length - 1].length === 2) parts.push("");
  return parts.join(".");
}

interface CalendarProps {
  id: string;
  month: Date;
  picked: string;
  min?: string;
  max?: string;
  onMonth: (month: Date) => void;
  onPick: (iso: string) => void;
}

function MonthButton({ label, arrow, disabled, onClick }: { label: string; arrow: string; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} disabled={disabled} onClick={onClick}>
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
        <path d={arrow} />
      </svg>
    </button>
  );
}

function Calendar({ id, month, picked, min, max, onMonth, onPick }: CalendarProps) {
  const today = useToday();
  const year = month.getFullYear();
  const index = month.getMonth();
  const days = Array.from({ length: new Date(year, index + 1, 0).getDate() }, (_, i) => new Date(year, index, i + 1));

  return (
    <div id={id} className="datefield-cal" role="group" aria-label="Календарь">
      <div className="datefield-head">
        <MonthButton
          label="Прошлый месяц"
          arrow="M12 5l-5 5 5 5"
          disabled={!!min && toIso(days[0]) <= min}
          onClick={() => onMonth(new Date(year, index - 1, 1))}
        />
        <span className="datefield-month" aria-live="polite">
          {MONTHS[index]} {year}
        </span>
        <MonthButton
          label="Следующий месяц"
          arrow="M8 5l5 5-5 5"
          disabled={!!max && toIso(days[days.length - 1]) >= max}
          onClick={() => onMonth(new Date(year, index + 1, 1))}
        />
      </div>
      <div className="datefield-days">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday} aria-hidden>
            {weekday}
          </span>
        ))}
        {days.map((day, i) => {
          const iso = toIso(day);
          return (
            <button
              key={iso}
              type="button"
              style={i === 0 ? { gridColumnStart: ((day.getDay() + 6) % 7) + 1 } : undefined}
              disabled={(!!min && iso < min) || (!!max && iso > max)}
              aria-label={`${formatDay(day)} ${year}`}
              aria-pressed={iso === picked}
              aria-current={today && toIso(today) === iso ? "date" : undefined}
              onClick={() => onPick(iso)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface DateFieldProps {
  id: string;
  /** YYYY-MM-DD, or an empty string. */
  value: string;
  onChange: (iso: string) => void;
  min?: string;
  max?: string;
  describedBy?: string;
  invalid?: boolean;
  className?: string;
}

export function DateField({ id, value, onChange, min, max, describedBy, invalid, className }: DateFieldProps) {
  const today = useToday();
  const [text, setText] = useState(() => toDotted(value));
  const [seenValue, setSeenValue] = useState(value);
  const [reported, setReported] = useState(value);
  const [month, setMonth] = useState<Date | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const isOpen = month !== null;

  // The value was changed from outside: show it, unless it only echoes what was typed here.
  if (value !== seenValue) {
    setSeenValue(value);
    if (value !== reported) {
      setReported(value);
      setText(toDotted(value));
    }
  }

  const problemWith = (iso: string) => {
    if (!parseIso(iso)) return "Такого дня нет";
    if (min && iso < min) return `Не раньше ${toDotted(min)}`;
    if (max && iso > max) return `Не позже ${toDotted(max)}`;
    return "";
  };

  const typed = toIsoText(text);
  const error = typed && typed !== value ? problemWith(typed) : "";

  const update = (next: string) => {
    setText(next);
    const iso = toIsoText(next);
    const valid = iso && !problemWith(iso) ? iso : "";
    if (valid === reported) return;
    setReported(valid);
    onChange(valid);
  };

  const onType = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const raw = input.value;
    const caret = input.selectionStart ?? raw.length;
    const atEnd = caret === raw.length;
    const deleting = (event.nativeEvent as InputEvent).inputType?.startsWith("delete");
    let next = raw;
    let nextCaret = caret;
    if (!deleting) {
      next = withDots(raw, atEnd);
      if (next[caret] === "." && /\d\d$/.test(next.slice(0, caret))) nextCaret = caret + 1;
    } else if (!atEnd && caret > 0 && raw.length === text.length - 1 && text[caret] === ".") {
      // Deleting a dot removes the digit before it instead.
      next = `${raw.slice(0, caret - 1)}.${raw.slice(caret)}`;
      nextCaret = caret - 1;
    }
    if (!atEnd) {
      input.value = next;
      input.setSelectionRange(nextCaret, nextCaret);
    }
    update(next);
  };

  const onBlur = () => {
    const iso = toIsoText(text.replace(/^(\d{1,2}\.\d{1,2}\.)(\d\d)$/, "$120$2"));
    if (parseIso(iso)) update(toDotted(iso));
  };

  const close = () => {
    setMonth(null);
    button.current?.focus();
  };

  const toggle = () => {
    if (isOpen) return setMonth(null);
    let shown = parseIso(typed) ?? today;
    if (!shown) return;
    const first = parseIso(min);
    const last = parseIso(max);
    if (first && shown < first) shown = first;
    if (last && shown > last) shown = last;
    setMonth(new Date(shown.getFullYear(), shown.getMonth(), 1));
  };

  // Captured on the window, so Escape closes the calendar and not the dialog around it.
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setMonth(null);
      button.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [isOpen]);

  const errorId = `${id}-error`;
  const calendarId = `${id}-calendar`;
  return (
    <div className={cn("datefield", className)}>
      <div className="datefield-row">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder="дд.мм.гггг"
          value={text}
          onChange={onType}
          onBlur={onBlur}
          aria-invalid={!!error || invalid || undefined}
          aria-describedby={[error && errorId, describedBy].filter(Boolean).join(" ") || undefined}
        />
        <button
          ref={button}
          type="button"
          className="datefield-btn"
          aria-label="Открыть календарь"
          aria-expanded={isOpen}
          aria-controls={isOpen ? calendarId : undefined}
          onClick={toggle}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
            <path d="M3 5.5h14v11H3zM3 9h14M7 3v4M13 3v4" />
          </svg>
        </button>
      </div>
      {error && (
        <span id={errorId} className="field-error" role="alert">
          {error}
        </span>
      )}
      {month && (
        <Calendar
          id={calendarId}
          month={month}
          picked={typed}
          min={min}
          max={max}
          onMonth={setMonth}
          onPick={(iso) => {
            update(toDotted(iso));
            close();
          }}
        />
      )}
    </div>
  );
}
