import defaults from "./prices.json";

/*
 * Every price on the site, in tenge. prices.json holds the starting ones; the owner changes them on
 * /zayavki/ceny, and the changes come from the database with each page. Read a price while rendering,
 * never into a constant of a module: that would keep the starting price.
 */

export type PriceKey = keyof typeof defaults;
export type Prices = Record<PriceKey, number>;

export const startingPrices: Prices = defaults;
let changedPrices: Partial<Prices> = {};

export const isPriceKey = (key: string): key is PriceKey => Object.hasOwn(defaults, key);

/** Puts the owner's prices in force. They are the same for every visitor. */
export function applyPrices(changed: Partial<Prices>) {
  changedPrices = changed;
}

export function getPrice(key: string): number {
  if (!isPriceKey(key)) throw new Error(`Unknown price: ${key}`);
  return changedPrices[key] ?? startingPrices[key];
}

/** "55 000 ₸" */
export const formatAmount = (amount: number) =>
  `${amount.toLocaleString("ru-RU").replace(/\s/g, "\u00a0")}\u00a0₸`;

export const priceText = (key: PriceKey) => formatAmount(getPrice(key));

/** Puts prices in place of "{{brelok-gora}}" in a text; "{{price}}" is the price of the thing itself. */
export const fillPrices = (text: string, own = "") =>
  text.replace(/\{\{(.+?)\}\}/g, (_, key: string) => (key === "price" ? own : formatAmount(getPrice(key))));
