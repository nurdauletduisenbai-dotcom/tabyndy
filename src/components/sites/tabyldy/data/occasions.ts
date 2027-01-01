import { addDays, daysBetween, startOfDay } from "../lib/dates";

export type OccasionId =
  | "birthday" | "newyear" | "feb14" | "march8" | "nauryz" | "mothers" | "toi"
  | "baby" | "home" | "car" | "finish" | "school" | "justso";

export type RecipientId =
  | "mom" | "dad" | "partner" | "kid" | "friend"
  | "colleague" | "teacher" | "grand" | "couple" | "self";

interface Occasion {
  label: string;
  /** "Ищу подарок на Новый год" */
  say: string;
  /** Key of this occasion in the gift weights. */
  weight: string;
  /** The gift is about the occasion itself, so hobbies are not asked. */
  ownThing?: boolean;
  /** People this occasion does not apply to. */
  not?: RecipientId[];
}

export const occasions: Record<OccasionId, Occasion> = {
  birthday: { label: "День рождения", say: "на день рождения", weight: "birthday" },
  newyear: { label: "Новый год", say: "на Новый год", weight: "newyear" },
  feb14: {
    label: "14 февраля",
    say: "на 14 февраля",
    weight: "justso",
    not: ["kid", "grand", "teacher", "colleague", "mom", "dad"],
  },
  march8: { label: "8 Марта", say: "на 8 Марта", weight: "march8", not: ["dad"] },
  nauryz: { label: "Наурыз", say: "на Наурыз", weight: "nauryz" },
  mothers: {
    label: "День матери",
    say: "на День матери",
    weight: "march8",
    not: ["dad", "kid", "colleague", "teacher", "friend", "self", "couple"],
  },
  toi: { label: "Свадьба, годовщина", say: "на свадьбу или годовщину", weight: "toi", not: ["kid", "teacher"] },
  baby: {
    label: "Рождение, тұсаукесер",
    say: "на рождение или тұсаукесер",
    weight: "baby",
    ownThing: true,
    not: ["colleague", "teacher", "self", "dad", "mom", "grand"],
  },
  home: { label: "Новоселье", say: "на новоселье", weight: "home", not: ["kid", "teacher"] },
  car: { label: "Новая машина", say: "к новой машине", weight: "newcar", ownThing: true, not: ["kid", "teacher"] },
  finish: { label: "Финиш, рекорд", say: "в честь финиша", weight: "finish", not: ["grand", "teacher"] },
  school: {
    label: "Школа, выпускной",
    say: "к школьному празднику",
    weight: "school",
    not: ["mom", "dad", "partner", "grand", "couple", "self", "colleague", "friend"],
  },
  justso: { label: "Просто так", say: "без повода", weight: "justso" },
};

export const recipients: Record<RecipientId, string> = {
  mom: "Маме",
  dad: "Папе",
  partner: "Любимому человеку",
  kid: "Ребёнку",
  friend: "Другу или подруге",
  colleague: "Коллеге или руководителю",
  teacher: "Учителю или тренеру",
  grand: "Бабушке или дедушке",
  couple: "Паре или семье",
  self: "Себе",
};

/** "Ищу подарок маме" */
export const recipientDative = (id: RecipientId) => recipients[id].replace(/^./, (letter) => letter.toLowerCase());

export const isRecipient = (value: string): value is RecipientId => Object.hasOwn(recipients, value);

const recipientIds = Object.keys(recipients) as RecipientId[];

export const isOccasion = (value: string): value is OccasionId => Object.hasOwn(occasions, value);

export const recipientsFor = (occasion?: OccasionId) =>
  recipientIds.filter((id) => !(occasion && occasions[occasion].not?.includes(id)));

const yearly = (month: number, day: number) => (today: Date) => {
  const date = new Date(today.getFullYear(), month, day);
  return date < today ? new Date(today.getFullYear() + 1, month, day) : date;
};

/** Mother's Day is the second Sunday of May. */
const secondSundayOfMay = (year: number) => {
  const first = new Date(year, 4, 1);
  return addDays(first, ((7 - first.getDay()) % 7) + 7);
};

const calendar: { id: OccasionId; until: string; next: (today: Date) => Date }[] = [
  { id: "newyear", until: "Нового года", next: yearly(11, 31) },
  { id: "feb14", until: "14 февраля", next: yearly(1, 14) },
  { id: "march8", until: "8 Марта", next: yearly(2, 8) },
  { id: "nauryz", until: "Наурыза", next: yearly(2, 21) },
  {
    id: "mothers",
    until: "Дня матери",
    next: (today) => {
      const thisYear = secondSundayOfMay(today.getFullYear());
      return thisYear < today ? secondSundayOfMay(today.getFullYear() + 1) : thisYear;
    },
  },
];

export interface DatedOccasion {
  id: OccasionId;
  until: string;
  date: Date;
  days: number;
}

export function upcomingOccasions(today: Date): DatedOccasion[] {
  const start = startOfDay(today);
  return calendar
    .map(({ id, until, next }) => {
      const date = next(start);
      return { id, until, date, days: daysBetween(start, date) };
    })
    .sort((a, b) => a.days - b.days);
}

export const occasionDate = (id: OccasionId, today: Date) =>
  upcomingOccasions(today).find((occasion) => occasion.id === id) ?? null;

export interface OccasionChip {
  id: OccasionId;
  label: string;
  days: number | null;
}

/** The finder's chips: birthday, the holidays of the next five months, then undated occasions. */
export function occasionChips(today: Date): OccasionChip[] {
  const dated = upcomingOccasions(today)
    .filter(({ days }) => days <= 150)
    .slice(0, 4)
    .map(({ id, days }) => ({ id, label: occasions[id].label, days }));
  const undated = (["toi", "baby", "home", "car", "finish", "school", "justso"] as const).map((id) => ({
    id,
    label: occasions[id].label,
    days: null,
  }));
  return [{ id: "birthday", label: occasions.birthday.label, days: null }, ...dated, ...undated];
}
