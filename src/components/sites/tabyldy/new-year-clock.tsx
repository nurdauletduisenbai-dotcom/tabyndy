"use client";

import { useSyncExternalStore } from "react";
import { formatDays } from "./lib/dates";

const ALMATY_OFFSET_MS = 5 * 3600 * 1000;

const everySecond = (notify: () => void) => {
  const timer = window.setInterval(notify, 1000);
  return () => window.clearInterval(timer);
};

/** Seconds until midnight on 31 December in Almaty; 0 all through January. */
function secondsLeft() {
  const now = Date.now();
  const almaty = new Date(now + ALMATY_OFFSET_MS);
  if (almaty.getUTCMonth() === 0) return 0;
  return Math.max(0, Math.ceil((Date.UTC(almaty.getUTCFullYear(), 11, 31, 19) - now) / 1000));
}

const two = (value: number) => String(value).padStart(2, "0");

export function NewYearClock() {
  const left = useSyncExternalStore(everySecond, secondsLeft, () => null);
  if (left === 0) return <p className="ny-clock ny-happy">С Новым годом!</p>;

  const days = Math.floor((left ?? 0) / 86400);
  const time = [Math.floor(((left ?? 0) % 86400) / 3600), Math.floor(((left ?? 0) % 3600) / 60), (left ?? 0) % 60];
  return (
    <p className="ny-clock">
      <span className="ny-label">До Нового года</span>
      <span className={left === null ? "ny-time num invisible" : "ny-time num"} role="timer">
        {days > 0 && `${formatDays(days)} `}
        {time.map(two).join(":")}
      </span>
    </p>
  );
}
