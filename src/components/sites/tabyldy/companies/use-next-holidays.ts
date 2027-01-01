"use client";

import { formatDay, parseIso, toIso } from "../lib/dates";
import { useToday } from "../lib/use-today";
import { holidays } from "./company-data";

/** Holidays that can still be ordered for, with the last day to write as "20 февраля". */
export function useNextHolidays() {
  const today = useToday();
  if (!today) return [];
  return holidays
    .filter(({ orderUntil }) => orderUntil >= toIso(today))
    .map(({ name, orderUntil }) => ({ name, until: formatDay(parseIso(orderUntil) ?? today) }));
}
