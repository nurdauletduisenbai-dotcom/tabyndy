import { formatDay, parseIso } from "../lib/dates";
import {
  isOccasion,
  isRecipient,
  occasions,
  type OccasionId,
  recipientDative,
  type RecipientId,
} from "./occasions";

export type BudgetId = "b5" | "b12" | "b25" | "b50" | "b50plus" | "any";
export type HobbyId =
  | "run" | "trail" | "bike" | "swim" | "kidsport" | "gym" | "car" | "dog" | "cat" | "travel";

interface Budget {
  label: string;
  /** The budget as a sentence in the message to the workshop. */
  say: string;
  min: number;
  max: number;
}

const upTo = (max: number, amount: string): Budget => ({
  label: `До ${amount} ₸`,
  say: `До ${amount} ₸`,
  min: 0,
  max,
});

export const budgets: Record<BudgetId, Budget> = {
  b5: upTo(5000, "5\u00a0000"),
  b12: upTo(12000, "12\u00a0000"),
  b25: upTo(25000, "25\u00a0000"),
  b50: upTo(50000, "50\u00a0000"),
  b50plus: { label: "Больше 50\u00a0000 ₸", say: "Больше 50\u00a0000 ₸", min: 50000, max: Infinity },
  any: { label: "Не важен", say: "Бюджет не важен", min: 0, max: Infinity },
};

interface Hobby {
  label: string;
  /** "Любит бег": the verb for him or her, for oneself and for two people, then the rest. */
  verbs: [one: string, self: string, two: string];
  rest: string;
}

const LOVES: Hobby["verbs"] = ["любит", "люблю", "любят"];
const LIVES: Hobby["verbs"] = ["живёт", "живу", "живут"];

export const hobbies: Record<HobbyId, Hobby> = {
  run: { label: "Бег", verbs: LOVES, rest: "бег" },
  trail: { label: "Горы и походы", verbs: LOVES, rest: "горы" },
  bike: { label: "Велосипед", verbs: LOVES, rest: "велосипед" },
  swim: { label: "Плавание, триатлон", verbs: LOVES, rest: "плавание" },
  kidsport: { label: "Копит медали", verbs: ["копит", "коплю", "копят"], rest: "медали" },
  gym: { label: "Зал", verbs: ["ходит", "хожу", "ходят"], rest: "в зал" },
  car: { label: "Своя машина", verbs: LOVES, rest: "свою машину" },
  dog: { label: "Собака", verbs: LIVES, rest: "с собакой" },
  cat: { label: "Кошка", verbs: LIVES, rest: "с кошкой" },
  travel: { label: "Путешествия", verbs: LOVES, rest: "путешествия" },
};

export const hobbyIds = Object.keys(hobbies) as HobbyId[];
export const budgetIds = Object.keys(budgets) as BudgetId[];
export const MAX_HOBBIES = 3;

/** What the visitor told the gift finder. */
export interface GiftQuery {
  who?: RecipientId;
  loves: HobbyId[];
  when?: OccasionId;
  /** The day the visitor typed, as YYYY-MM-DD. */
  by?: string;
  budget?: BudgetId;
}

export const emptyQuery: GiftQuery = { loves: [] };

/** Reads answers from an address such as /podbor?o=birthday&who=mom&i=run&b=b25. */
export function parseGiftQuery(params: URLSearchParams): GiftQuery {
  const who = params.get("who") ?? "";
  const when = params.get("o") ?? "";
  const by = params.get("by") ?? "";
  const budget = params.get("b") ?? "";
  const loves = [...new Set((params.get("i") ?? "").split(","))].filter((id): id is HobbyId =>
    Object.hasOwn(hobbies, id),
  );
  const occasion = isOccasion(when) ? when : undefined;
  return {
    who: isRecipient(who) ? who : undefined,
    loves: occasion && occasions[occasion].ownThing ? [] : loves.slice(0, MAX_HOBBIES),
    when: occasion,
    by: parseIso(by) ? by : undefined,
    budget: Object.hasOwn(budgets, budget) ? (budget as BudgetId) : undefined,
  };
}

export function giftSearch({ who, loves = [], when, by, budget }: Partial<GiftQuery>) {
  const params = new URLSearchParams();
  if (when) params.set("o", when);
  if (by) params.set("by", by);
  if (who) params.set("who", who);
  if (loves.length) params.set("i", loves.join(","));
  if (budget) params.set("b", budget);
  return params.toString().replace(/%2C/g, ",");
}

const joinWords = (words: string[]) =>
  words.length <= 1 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} и ${words[words.length - 1]}`;

/** "Любит бег и горы, живёт с собакой" */
function hobbiesInWords(loves: HobbyId[], who?: RecipientId) {
  const form = who === "self" ? 1 : who === "couple" ? 2 : 0;
  const byVerb = new Map<string, string[]>();
  for (const id of loves) {
    const { verbs, rest } = hobbies[id];
    byVerb.set(verbs[form], [...(byVerb.get(verbs[form]) ?? []), rest]);
  }
  const text = [...byVerb].map(([verb, rests]) => `${verb} ${joinWords(rests)}`).join(", ");
  return text.replace(/^./, (letter) => letter.toUpperCase());
}

/** The answers as the opening of a message: "Ищу подарок на Новый год маме. Любит горы. До 25 000 ₸." */
export function queryInWords({ who, loves, when, by, budget }: GiftQuery, due: Date | null) {
  const occasion = when ? ` ${occasions[when].say}` : "";
  const person = who ? ` ${recipientDative(who)}` : "";
  const day = due && by ? `, к ${formatDay(due)}` : "";
  return [
    `Ищу подарок${occasion}${person}${day}.`,
    loves.length > 0 && `${hobbiesInWords(loves, who)}.`,
    budget && `${budgets[budget].say}.`,
  ]
    .filter(Boolean)
    .join(" ");
}
