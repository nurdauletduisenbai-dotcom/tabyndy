import { type GiftQuery } from "../data/gift-answers";
import { hobbiesFor } from "../lib/match-gifts";

export type Step = "when" | "who" | "hobby" | "budget";

export const stepNames: Record<Step, { title: string; empty: string }> = {
  when: { title: "Повод", empty: "любой" },
  who: { title: "Кому", empty: "кому угодно" },
  hobby: { title: "Увлечение", empty: "любое" },
  budget: { title: "Бюджет", empty: "любой" },
};

/** Hobbies are asked only when some gift for this person and occasion depends on them. */
export const stepsFor = ({ who, when }: GiftQuery): Step[] =>
  hobbiesFor(who, when).length ? ["when", "who", "hobby", "budget"] : ["when", "who", "budget"];

export function isAnswered(query: GiftQuery, step: Step) {
  if (step === "who") return !!query.who;
  if (step === "hobby") return query.loves.length > 0;
  if (step === "when") return !!query.when || !!query.by;
  return !!query.budget;
}

/** The question to open on arrival: none when at most one is left. */
export function firstStep(query: GiftQuery): Step | null {
  const left = stepsFor(query).filter((step) => !isAnswered(query, step));
  return left.length <= 1 ? null : left[0];
}
