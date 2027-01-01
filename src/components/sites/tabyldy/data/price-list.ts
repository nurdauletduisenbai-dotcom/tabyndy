import { staffGifts } from "../companies/company-data";
import { getPrice, isPriceKey, type PriceKey } from "./prices";
import { getVariants, productGroups, products } from "./products";

export interface PriceEntry {
  key: PriceKey;
  label: string;
  /** An extra may cost nothing; a thing may not. */
  isExtra?: boolean;
}

export interface PricedThing {
  name: string;
  note?: string;
  lines: PriceEntry[];
}

export interface PriceSection {
  id: string;
  title: string;
  things: PricedThing[];
}

const line = (key: string, label: string, isExtra?: boolean): PriceEntry => {
  if (!isPriceKey(key)) throw new Error(`Unknown price: ${key}`);
  return { key, label, isExtra };
};

const puzzles: PricedThing[] = [
  {
    name: "Казахстан",
    lines: [
      line("puzzle.country.s", "24 × 13 см"),
      line("puzzle.country.m", "33 × 18 см"),
      line("puzzle.country.l", "45 × 25 см"),
    ],
  },
  {
    name: "Горы и города",
    lines: [
      line("puzzle.place.s", "15 × 15 см"),
      line("puzzle.place.m", "20 × 20 см"),
      line("puzzle.place.l", "28 × 28 см"),
    ],
  },
  {
    name: "Доплата за детали",
    note: "Меньше всего деталей, 27 или 25, уже в цене размера.",
    lines: [
      line("puzzle.cut.1", "67 деталей, у гор и городов 64", true),
      line("puzzle.cut.2", "128 деталей, у гор и городов 121", true),
      line("puzzle.cut.3", "244 детали, у гор и городов 225", true),
    ],
  },
  {
    name: "Доплата за высоту",
    note: "Низкая высота уже в цене размера.",
    lines: [line("puzzle.height.1", "Средняя", true), line("puzzle.height.2", "Высокая", true)],
  },
  {
    name: "Коробка",
    lines: [line("puzzle.box.karton", "Картонная", true), line("puzzle.box.plastik", "Пластиковая", true)],
  },
];

/** Prices next to the main ones: in the description or for an option. */
const extras: Record<string, PriceEntry[] | undefined> = {
  "tajl-lyuboj-marshrut": [line("tajl-lyuboj-marshrut.set", "Набор из трёх, от")],
  "figurka-po-foto": [line("figurka-po-foto.item", "Доплата за предмет в руку", true)],
  "relief-vershiny": [line("relief-vershiny.mini", "Мини-рельеф без трека")],
  "priz-imennoj": [line("priz-imennoj.batch", "За штуку от 10 штук с логотипом, от")],
  sertifikat: [
    line("sertifikat.card", "Доплата за картхолдер", true),
    line("sertifikat.detail", "Доплата за свою деталь на горе, от", true),
  ],
};

const notes: Record<string, string | undefined> = {
  sertifikat: "Сертификат на гору стоит столько же, сколько «Каменная вершина» этого размера.",
};

function linesOf(slug: string, unit?: string): PriceEntry[] {
  // A certificate for a sum is named after its price, which is what changes here.
  if (slug === "sertifikat") {
    const sums = getVariants(slug).filter(({ stone }) => !stone);
    return sums.map(({ id }, index) => line(`${slug}.${id}`, `На сумму, ${index + 1}-й вариант`));
  }
  const variants = getVariants(slug);
  if (variants.length) return variants.map(({ id, label }) => line(`${slug}.${id}`, label));
  // "/ шт от 50"
  return [line(slug, unit ? `Цена ${unit.replace("/ шт", "за штуку,")} штук` : "Цена")];
}

const gifts = productGroups.flatMap(({ id, label }): PriceSection[] => {
  const things = products
    .filter(({ group }) => group === id)
    .map(({ slug, name, unit }) => ({
      name,
      note: notes[slug],
      lines: [...linesOf(slug, unit), ...(extras[slug] ?? [])],
    }));
  return things.length ? [{ id, title: label, things }] : [];
});

const staff = staffGifts.map(({ id, name }) => ({
  name,
  lines: [
    line(`company.${id}.10`, "За штуку, 10–29 штук"),
    line(`company.${id}.30`, "За штуку, 30–99 штук"),
    line(`company.${id}.100`, "За штуку, от 100 штук"),
  ],
}));

/** Every price the owner can change, in the order of the page. */
export const priceSections: PriceSection[] = [
  { id: "puzzles", title: "3D-пазлы", things: puzzles },
  ...gifts,
  { id: "companies", title: "Компаниям", things: staff },
  {
    id: "delivery",
    title: "Доставка",
    things: [
      {
        name: "Доставка",
        lines: [line("delivery.courier", "Курьер по Астане, от"), line("delivery.post", "Казпочта, от")],
      },
    ],
  },
];

const priceLines = priceSections.flatMap(({ things }) => things.flatMap(({ lines }) => lines));

/** The prices in force for every line of the list. */
export const currentPrices = () =>
  Object.fromEntries(priceLines.map(({ key }) => [key, getPrice(key)])) as Record<PriceKey, number>;

const MIN_PRICE = 100;
const MAX_PRICE = 10_000_000;

/** Reads "75 000" as the owner typed it; `error` says what is wrong with it. */
export function checkPrice(key: string, typed: string): { price: number } | { error: string } {
  const found = priceLines.find((item) => item.key === key);
  const text = typed.replace(/[\s₸]/g, "");
  if (!found || !/^\d+$/.test(text)) return { error: "Напишите цену цифрами, без копеек." };
  const price = Number(text);
  if (found.isExtra && price === 0) return { price };
  if (price < MIN_PRICE) return { error: `Не меньше ${MIN_PRICE} ₸.` };
  if (price > MAX_PRICE) return { error: "Не больше 10 000 000 ₸." };
  return { price };
}
