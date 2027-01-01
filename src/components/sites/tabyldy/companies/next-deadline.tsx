"use client";

import { useNextHolidays } from "./use-next-holidays";

/** The nearest holiday that can still be ordered for. */
export function NextDeadline() {
  const [next] = useNextHolidays();
  return (
    <section className="border-y border-line bg-paper" aria-label="Ближайший срок заявки">
      <div className="wrap flex min-h-16 items-center gap-3 py-4">
        <span className="route-dot" aria-hidden />
        <p className="m-0 font-medium">
          {next
            ? `${next.name}: заявки на подарки ждём до ${next.until}. Большой тираж присылайте раньше.`
            : "Именные подарки к праздникам. Заявку лучше прислать за 2–3 недели."}
        </p>
      </div>
    </section>
  );
}
