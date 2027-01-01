"use client";

import { useNextHolidays } from "./use-next-holidays";

export function DeadlineRows() {
  const holidays = useNextHolidays();
  if (!holidays.length) {
    return <p className="m-0 max-w-[40ch] text-ink-2">Заявку лучше прислать за 2–3 недели до праздника.</p>;
  }
  return (
    <dl className="m-0 grid">
      {holidays.map(({ name, until }) => (
        <div key={name} className="grid gap-1 border-t border-line py-3 last:border-b">
          <dt className="font-semibold">{name}</dt>
          <dd className="m-0 text-ink-2">Заявка до {until}.</dd>
        </div>
      ))}
    </dl>
  );
}
