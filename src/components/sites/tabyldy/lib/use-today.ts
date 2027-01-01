"use client";

import { useMemo, useSyncExternalStore } from "react";

const never = () => () => {};
const todayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
};

/** Today at midnight in the visitor's time zone; null while rendering on the server. */
export function useToday(): Date | null {
  const key = useSyncExternalStore(never, todayKey, () => "");
  return useMemo(() => {
    if (!key) return null;
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month, day);
  }, [key]);
}
