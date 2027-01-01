import { formatDay, parseIso, startOfDay } from "../lib/dates";
import { getPrice } from "./prices";
import racesJson from "./races.json";

export type RaceStyleId = "city" | "route" | "topo";

export interface Race {
  slug: string;
  name: string;
  city: string;
  date: string;
  /** The day of the race; when `exact` is false, the last day it could be. */
  iso: string;
  exact: boolean;
  preorderIso?: string;
  /** When the race is held next. */
  next: string;
  distances: string;
  note?: string;
  season: "spring" | "summer" | "autumn";
  /** Map styles that suit the course; all of them when missing. */
  styles?: string[];
}

export interface RaceStyle {
  id: RaceStyleId;
  title: string;
  price: number;
  body: string;
  frame: string;
  sample: string;
  sampleAlt: string;
}

/** The framed race map, the only product made for a particular race. */
export const RACE_MAP = "relief-trassy-s-medalyu";
export const DEFAULT_RACE = "almaty-marathon-2026";

export const races = racesJson as Race[];

export const raceStyles: RaceStyle[] = [
  {
    id: "city",
    title: "Полный город",
    get price() {
      return getPrice(`${RACE_MAP}.city`);
    },
    body: "Весь город в объёме: каждый дом, парк и улица по всей карте.",
    frame: "Толстая рама из багетной мастерской, настоящее стекло.",
    sample: "/sites/tabyldy/img/route/style_city.jpg",
    sampleAlt: "Пример: карта забега в Венсенском лесу, все дома и деревья в объёме",
  },
  {
    id: "route",
    title: "Трасса",
    get price() {
      return getPrice(`${RACE_MAP}.route`);
    },
    body: "Улицы и парки по всей карте, дома и деревья в объёме только вдоль маршрута. Основа бежевая.",
    frame: "Рама тоньше, лёгкое акриловое стекло.",
    sample: "/sites/tabyldy/img/route/style_route.jpg",
    sampleAlt: "Пример: та же карта на бежевой основе, объём только вдоль красной линии маршрута",
  },
  {
    id: "topo",
    title: "Рельеф",
    get price() {
      return getPrice(`${RACE_MAP}.topo`);
    },
    body: "Горы, холмы и вода без домов: видно каждый подъём трассы.",
    frame: "Толстая рама из багетной мастерской, настоящее стекло.",
    sample: "/sites/tabyldy/img/route/style_topo.jpg",
    sampleAlt: "Наша напечатанная карта Гонконгского марафона: белый рельеф, голубая вода, красная трасса",
  },
];

export const stylesFor = (race: Race) =>
  raceStyles.filter(({ id }) => !race.styles || race.styles.includes(id));

/** Finish times shown as an example until the visitor types their own. */
const sampleTimes: Record<string, string | undefined> = {
  "almaty-half-2026": "1:52:40",
  "tengri-ultra-2026": "6:40:00",
  "ironman-astana-2026": "1:48:20",
  "almaty-marathon-2026": "3:58:12",
  "turkistan-marathon-2026": "4:12:30",
  "city-run-2026": "54:12",
};

export const sampleTime = (slug: string) => sampleTimes[slug] ?? "3:58:12";

const dayOf = (iso: string) => parseIso(iso)?.getTime() ?? 0;

export type RaceStatus =
  | { kind: "past"; text: string; next: string }
  | { kind: "preorder" | "soon"; text: string };

/** Whether the race is over, open for preorder or coming up, in words. */
export function raceStatus(race: Race, today: Date): RaceStatus {
  const now = startOfDay(today).getTime();
  if (dayOf(race.iso) < now) {
    return { kind: "past", text: "Уже прошёл. Впишем ваше время.", next: `Следующий: ${race.next}.` };
  }
  const preorder = parseIso(race.preorderIso);
  if (preorder && preorder.getTime() >= now) {
    return { kind: "preorder", text: `Предзаказ до ${formatDay(preorder)}. Время впишем после финиша.` };
  }
  const start = race.exact ? `Старт ${formatDay(new Date(dayOf(race.iso)))}. ` : "";
  return { kind: "soon", text: `${start}Время впишем после финиша.` };
}

/** Upcoming races first, each part in date order. */
export function racesByDate(today: Date | null): Race[] {
  if (!today) return races;
  const now = startOfDay(today).getTime();
  const sorted = [...races].sort((a, b) => dayOf(a.iso) - dayOf(b.iso));
  return [
    ...sorted.filter(({ iso }) => dayOf(iso) >= now),
    ...sorted.filter(({ iso }) => dayOf(iso) < now),
  ];
}

/** Races with a known date that are still ahead. */
export const upcomingRaces = (today: Date) =>
  races.filter(({ exact, iso }) => exact && dayOf(iso) >= startOfDay(today).getTime());
