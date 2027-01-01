const MONTHS_GENITIVE = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря",
];

/** Public holidays in Kazakhstan, as month-day. */
const HOLIDAYS = new Set([
  "1-1", "1-2", "1-7", "3-8", "3-21", "3-22", "3-23",
  "5-1", "5-7", "5-9", "7-6", "8-30", "10-25", "12-16",
]);

const DAY_MS = 864e5;

const isHoliday = (date: Date) => HOLIDAYS.has(`${date.getMonth() + 1}-${date.getDate()}`);

/** Sundays and holidays: no preview, packing or post on these days. */
export const isDayOff = (date: Date) => date.getDay() === 0 || isHoliday(date);

export const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

export const daysBetween = (from: Date, to: Date) =>
  Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY_MS);

/** "21 января" */
export const formatDay = (date: Date) => `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]}`;

export const toIso = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** Parses YYYY-MM-DD and rejects days that do not exist, such as 31 February. */
export function parseIso(value: string | undefined): Date | null {
  const match = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Number(match[1]), month, day);
  return date.getMonth() === month && date.getDate() === day ? date : null;
}

/** Two working days for the preview, the printing itself, then one working day to pack. */
export function readyDate(leadDays: number, today: Date): Date {
  const date = startOfDay(today);
  if (leadDays <= 0) return date;
  const advance = (days: number, skip: (date: Date) => boolean) => {
    let left = days;
    while (left > 0) {
      date.setDate(date.getDate() + 1);
      if (!skip(date)) left--;
    }
  };
  advance(2, isDayOff);
  advance(leadDays, isHoliday);
  advance(1, isDayOff);
  return date;
}

/** Russian plural: plural(2, "день", "дня", "дней") → "дня" */
export function plural(count: number, one: string, few: string, many: string) {
  const tens = Math.abs(count) % 100;
  const units = tens % 10;
  if (tens > 10 && tens < 20) return many;
  if (units > 1 && units < 5) return few;
  return units === 1 ? one : many;
}

export const formatDays = (count: number) => `${count} ${plural(count, "день", "дня", "дней")}`;
