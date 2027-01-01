import weights from "../data/gift-weights.json";
import { isRecipient, type RecipientId } from "../data/occasions";
import { getVariants, type Product, productGroups, products } from "../data/products";
import { readyDate } from "../lib/dates";

export const priceRanges = [
  { id: "do5", label: "до 5 000 ₸", min: 0, max: 5000 },
  { id: "do12", label: "до 12 000 ₸", min: 0, max: 12000 },
  { id: "do25", label: "до 25 000 ₸", min: 0, max: 25000 },
  { id: "do50", label: "до 50 000 ₸", min: 0, max: 50000 },
  { id: "ot50", label: "от 50 000 ₸", min: 50000, max: Infinity },
];

export const sortings = [
  { id: "cheap", label: "сначала дешевле" },
  { id: "fast", label: "сначала быстрее" },
];

const COMPANIES = "b2b";
const CERTIFICATES = "cert";
const IN_TIME = "uspeem";

const shortLabels: Record<string, string | undefined> = {
  maps: "Карты и рельефы",
  keychains: "Брелоки",
  lights: "Ночники",
  awards: "Награды",
  almaty: "Из Астаны",
};

export const groups = productGroups
  .filter(({ id }) => id !== COMPANIES && products.some(({ group }) => group === id))
  .map(({ id, label }) => ({ id, label: shortLabels[id] ?? label }));

export interface Filters {
  group: string | null;
  who: RecipientId | null;
  price: string | null;
  sort: string | null;
  /** Only what is ready by the date the visitor named. */
  inTime: boolean;
}

export const noFilters: Filters = { group: null, who: null, price: null, sort: null, inTime: false };

/** Reads "#mom+keychains+do12+cheap"; the order of the words does not matter. */
export function parseFilters(address: string): Filters {
  const filters = { ...noFilters };
  let words: string[] = [];
  try {
    words = decodeURIComponent(address).split("+");
  } catch {
    // A broken address shows everything.
  }
  for (const word of words) {
    if (groups.some(({ id }) => id === word)) filters.group = word;
    else if (isRecipient(word)) filters.who = word;
    else if (priceRanges.some(({ id }) => id === word)) filters.price = word;
    else if (sortings.some(({ id }) => id === word)) filters.sort = word;
    else if (word === IN_TIME) filters.inTime = true;
  }
  return filters;
}

export const filtersToHash = ({ who, group, price, sort, inTime }: Filters) =>
  [who, group, price, sort, inTime && IN_TIME].filter(Boolean).join("+");

/** The term of these products is agreed in chat, so no date can be promised. */
const termInChat = ({ when, leadDays }: Product) => !!when && leadDays > 0;

const suits = (slug: string, who: RecipientId) =>
  ((weights as Record<string, { who: Record<string, number> } | undefined>)[slug]?.who[who] ?? 0) > 0;

const pricesOf = ({ slug, price }: Product) => {
  const variants = getVariants(slug);
  return variants.length ? variants.map((variant) => variant.price) : [price];
};

const GOAT_YEAR = new Date(2027, 1, 6);

/** The stone mountain leads, then the goat until its year begins; samples in the making go last. */
function defaultPlace({ slug, soon }: Product, today: Date | null) {
  if (soon) return 3;
  if (slug === "kamennaya-vershina") return 0;
  return slug === "brelok-koza" && today && today < GOAT_YEAR ? 1 : 2;
}

const slowness = (product: Product) => (termInChat(product) ? 10000 : 0) + product.leadDays;

interface Selection {
  list: Product[];
  /** Left out only because their term is agreed in chat. */
  askInChat: number;
}

export function selectProducts(filters: Filters, due: Date | null, today: Date | null): Selection {
  const range = priceRanges.find(({ id }) => id === filters.price);
  const inTime = (product: Product) =>
    !due || !today || (!termInChat(product) && readyDate(product.leadDays, today) <= due);
  const suitable = products.filter(
    (product) =>
      product.group !== COMPANIES &&
      (!filters.group || product.group === filters.group) &&
      (!filters.who || product.group === CERTIFICATES || suits(product.slug, filters.who)) &&
      (!range || pricesOf(product).some((price) => price >= range.min && price <= range.max)),
  );
  const list = suitable.filter(inTime).sort((a, b) => {
    if (filters.sort === "cheap") return a.price - b.price;
    if (filters.sort === "fast") return slowness(a) - slowness(b);
    return defaultPlace(a, today) - defaultPlace(b, today);
  });
  const askInChat =
    due && today
      ? suitable.filter((product) => termInChat(product) && readyDate(product.leadDays, today) <= due).length
      : 0;
  return { list, askInChat };
}
