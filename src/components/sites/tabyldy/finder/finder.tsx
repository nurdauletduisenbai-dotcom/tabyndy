"use client";

import Link from "next/link";
import { useState } from "react";
import { type GiftQuery, giftSearch } from "../data/gift-answers";
import {
  isOccasion,
  occasionChips,
  occasionDate,
  type OccasionId,
  type RecipientId,
  recipients,
  recipientsFor,
} from "../data/occasions";
import { DateField } from "../date-field";
import { daysBetween, formatDay, formatDays, parseIso, plural, toIso } from "../lib/dates";
import { countGifts, dueDate } from "../lib/match-gifts";
import { useAnswer } from "../lib/stored-answers";
import { useToday } from "../lib/use-today";

/** Occasions shown before "Другой повод" is pressed; dated ones are always there. */
const ALWAYS_SHOWN: OccasionId[] = ["birthday", "toi"];

function TooLate({ due, until, today, search }: { due: Date; until: string; today: Date; search: string }) {
  const days = daysBetween(today, due);
  return (
    <>
      <p className="t-4 max-w-[34ch]">
        {days === 0 ? "Это уже сегодня." : `До ${until} ${formatDays(days)}.`} Напечатать не успеем, а сертификат на
        сумму пришлём в день оплаты.
      </p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link href="/podarki/sertifikat" className="btn">
          Подарить сертификат
        </Link>
        <Link href={`/podbor?${search}`} className="link">
          Что сделаем позже
        </Link>
      </div>
    </>
  );
}

/** "По какому поводу и кому?": two rows of chips and a count of the gifts that fit. */
export function Finder() {
  const today = useToday();
  const [storedWho, setWho] = useAnswer("who");
  const [storedBy, setBy] = useAnswer("by");
  const [, setStoredWhen] = useAnswer("when");
  const [when, setWhen] = useState<OccasionId | null>(null);
  const [day, setDay] = useState("");
  const [expanded, setExpanded] = useState(false);

  const occasion = when ?? undefined;
  const people = recipientsFor(occasion);
  const who = people.find((id) => id === storedWho);
  const chips = today ? occasionChips(today) : [];
  const shownChips = expanded
    ? chips
    : chips.filter(({ id, days }) => days !== null || ALWAYS_SHOWN.includes(id) || id === when);
  const dated = occasion && today ? occasionDate(occasion, today) : null;
  const asksForDay = !!occasion && !dated && occasion !== "justso";

  const query: GiftQuery = {
    who,
    loves: [],
    when: occasion,
    by: asksForDay && parseIso(day) ? day : undefined,
  };
  const due = dueDate(query, today);
  const count = who && today ? countGifts(query, today) : 0;
  const search = giftSearch(query);

  const chooseOccasion = (id: OccasionId) => {
    const next = when === id ? null : id;
    setWhen(next);
    setStoredWhen(next && next !== "justso" ? next : "");
    if (!today) return;
    if (!next || next === "justso") return setBy("");
    const date = occasionDate(next, today)?.date;
    if (date) return setBy(toIso(date));
    // Keep a day the visitor typed earlier, but not one left over from a holiday.
    const typed = parseIso(storedBy);
    const isHoliday = chips.some(
      ({ id: chip, days }) => days !== null && isOccasion(chip) && toIso(occasionDate(chip, today)!.date) === storedBy,
    );
    const kept = typed && typed >= today && !isHoliday ? storedBy : "";
    setDay(kept);
    setBy(kept);
  };

  const chooseRecipient = (id: RecipientId) => setWho(who === id ? "" : id);

  return (
    <section id="podbor" className="section scroll-mt-16" aria-labelledby="finder-title">
      <div className="wrap grid gap-8 md:grid-cols-12 md:gap-6">
        <div className="grid content-start gap-3 md:col-span-4">
          <h2 id="finder-title" className="t-2 max-w-[12ch]">
            По&nbsp;какому поводу и&nbsp;кому?
          </h2>
          <p className="max-w-[34ch] text-ink-2">Ответьте, и покажем, что подойдёт и что успеем.</p>
        </div>

        <div className="grid gap-7 md:col-span-8">
          <div className="grid gap-3">
            <span className="micro" id="finder-occasion">
              Повод
            </span>
            <div
              className="chips min-h-[88px] content-start"
              role="group"
              aria-labelledby="finder-occasion"
            >
              {shownChips.map(({ id, label, days }) => (
                <button
                  key={id}
                  type="button"
                  className="chip"
                  aria-pressed={when === id}
                  onClick={() => chooseOccasion(id)}
                >
                  {label}
                  {days !== null && (
                    <span className="num opacity-60">{days === 0 ? "сегодня" : formatDays(days)}</span>
                  )}
                </button>
              ))}
              {shownChips.length < chips.length && (
                <button type="button" className="chip" onClick={() => setExpanded(true)}>
                  Другой повод
                </button>
              )}
            </div>
            {asksForDay && today && (
              <div className="field mt-2 max-w-[300px]">
                <label htmlFor="finder-day">К какому дню? Можно пропустить</label>
                <DateField
                  id="finder-day"
                  min={toIso(today)}
                  value={day}
                  onChange={(iso) => {
                    setDay(iso);
                    setBy(iso);
                  }}
                />
              </div>
            )}
          </div>

          <div className="grid gap-3">
            <span className="micro" id="finder-person">
              Кому
            </span>
            <div className="chips" role="group" aria-labelledby="finder-person">
              {people.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="chip"
                  aria-pressed={who === id}
                  onClick={() => chooseRecipient(id)}
                >
                  {recipients[id]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid justify-items-start gap-4" aria-live="polite">
            {who && today && due && count === 0 ? (
              <TooLate due={due} until={dated?.until ?? formatDay(due)} today={today} search={search} />
            ) : (
              <Link href={search ? `/podbor?${search}` : "/podbor"} className="btn">
                {count > 0
                  ? `Показать ${count} ${plural(count, "подарок", "подарка", "подарков")}`
                  : "Подобрать подарок"}
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
