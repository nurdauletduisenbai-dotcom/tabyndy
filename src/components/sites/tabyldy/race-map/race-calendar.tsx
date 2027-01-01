"use client";

import { type Race, racesByDate, raceStatus, type RaceStatus } from "../data/races";
import { parseIso } from "../lib/dates";
import { useToday } from "../lib/use-today";
import { chooseRace, scrollToBuilder, useRaceChoice } from "./race-choice";

const yearOf = ({ iso }: Race) => parseIso(iso)?.getFullYear();

function RaceRow({ race, status, isChosen }: { race: Race; status: RaceStatus | null; isChosen: boolean }) {
  const isPast = status?.kind === "past";
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-4 border-t border-line py-5">
      <div className="grid gap-1">
        <h3 className="t-4 m-0">{race.name}</h3>
        <p className="num m-0">{race.exact || isPast ? race.date : `${race.date}, дата уточняется`}</p>
        <p className="m-0 text-ink-2">
          {race.city} · {race.distances}
        </p>
        <p className="small m-0 min-h-[1.55em]">
          {status && !isPast && <span className="route-dot mr-2 inline-block align-middle" aria-hidden />}
          {status?.kind === "past" ? `Прошёл. ${status.next}` : status?.text}
        </p>
      </div>
      <button
        type="button"
        className="chip"
        aria-pressed={isChosen}
        aria-label={`${isChosen ? "Выбран" : "Выбрать"}: ${race.name}`}
        onClick={() => {
          chooseRace({ race: race.slug });
          scrollToBuilder();
        }}
      >
        {isChosen ? "Выбран" : "Выбрать"}
      </button>
    </li>
  );
}

/** All races in the list; choosing one scrolls back up to the builder. */
export function RaceCalendar() {
  const today = useToday();
  const { race: chosen } = useRaceChoice();
  const list = racesByDate(today).map((race) => ({ race, status: today && raceStatus(race, today) }));
  const areAllPast = list.every(({ status }) => status?.kind === "past");
  const years = new Set(list.map(({ race }) => yearOf(race)));

  let title = "Календарь стартов";
  if (areAllPast) title = years.size === 1 ? `Забеги ${[...years][0]} года` : "Прошедшие забеги";
  let note = "";
  if (areAllPast) note = "Даты следующих стартов пока уточняются.";
  else if (today) note = "Если старт ещё впереди, время добавим после финиша.";

  return (
    <>
      <div className="mb-8 grid max-w-[60ch] gap-3">
        <h2 className="t-2 m-0">{title}</h2>
        <p className="m-0 text-ink-2">Выберите свой забег, впишем имя и время. {note}</p>
      </div>
      <ul className="m-0 grid list-none gap-x-12 p-0 md:grid-cols-2">
        {list.map(({ race, status }) => (
          <RaceRow key={race.slug} race={race} status={status} isChosen={race.slug === chosen} />
        ))}
      </ul>
    </>
  );
}
