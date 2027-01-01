import { puzzlesFrom } from "../puzzles/prices";
import { fillPrices, formatAmount, getPrice } from "./prices";
import groupsJson from "./product-groups.json";
import productsJson from "./products.json";
import { RACE_MAP, races } from "./races";
import variantsJson from "./variants.json";

export type ProductInput = "gpx" | "photo" | "logo" | "text" | "plate";

export type Tier = "entry" | "mid" | "premium";

export interface Product {
  slug: string;
  name: string;
  /** One line under the name. */
  short: string;
  group: string;
  tier: Tier;
  price: number;
  priceFrom?: boolean;
  unit?: string;
  image: string;
  image2?: string;
  leadDays: number;
  /** Shown instead of a date when the term is agreed by hand. */
  when?: string;
  /** The sample is still being made. */
  soon?: boolean;
  recipients: string[];
  inputs: ProductInput[];
  /** What the buyer has to send, when it is more specific than `inputs`. */
  asks?: string[];
  description: string[];
}

export interface Variant {
  id: string;
  label: string;
  price: number;
  when?: string;
  /** Certificates only: the size of the mountain it buys. */
  gora?: string;
  /** Certificates only: the stone mountain of this size, which sets the price. */
  stone?: string;
  /** Certificates only: comes in a printed card holder. */
  card?: boolean;
}

export const productGroups: { id: string; label: string }[] = groupsJson;

/** Prices and the texts that mention them are read anew each time: the owner can change a price. */
function withPrice(slug: string, { label, ...variant }: Omit<Variant, "price">): Variant {
  return {
    ...variant,
    get price() {
      if (!variant.stone) return getPrice(`${slug}.${variant.id}`);
      return getPrice(`kamennaya-vershina.${variant.stone}`) + (variant.card ? getPrice("sertifikat.card") : 0);
    },
    get label() {
      return fillPrices(label, formatAmount(this.price));
    },
  };
}

const variants: Record<string, Variant[] | undefined> = Object.fromEntries(
  Object.entries(variantsJson as Record<string, Omit<Variant, "price">[]>).map(([slug, list]) => [
    slug,
    list.map((variant) => withPrice(slug, variant)),
  ]),
);

export const products = (productsJson as Omit<Product, "price">[]).map(
  ({ short, description, ...product }): Product => ({
    ...product,
    /** A product with variants starts from the cheapest of them. */
    get price() {
      return cheapest(variants[product.slug] ?? [])?.price ?? getPrice(product.slug);
    },
    get short() {
      return fillPrices(short);
    },
    get description() {
      return description.map((paragraph) => fillPrices(paragraph));
    },
  }),
);

const bySlug = new Map(products.map((product) => [product.slug, product]));

/** Ordered from its own page, /pazly, and not listed in the catalogue. */
export const puzzleProduct: Product = {
  slug: "3d-pazl",
  name: "3D-пазл",
  short: "Казахстан, горы и города мира в объёме",
  group: "puzzles",
  tier: "mid",
  get price() {
    return puzzlesFrom();
  },
  priceFrom: true,
  image: "/sites/tabyldy/puzzles/kazakhstan-3d-large.webp",
  leadDays: 0,
  when: "срок скажем в чате",
  recipients: [],
  inputs: [],
  description: [],
};

export function getProduct(slug: string): Product {
  const product = slug === puzzleProduct.slug ? puzzleProduct : bySlug.get(slug);
  if (!product) throw new Error(`Unknown product: ${slug}`);
  return product;
}

export const hasProduct = (slug: string) => bySlug.has(slug);

/** "№ 007": the product's place in the catalogue. */
export const productNumber = (product: Product) =>
  `№ ${String(products.indexOf(product) + 1).padStart(3, "0")}`;

export const tierLabels: Record<Tier, string> = {
  entry: "знак внимания",
  mid: "подарок",
  premium: "большой подарок",
};

/** Gifts that come with an interactive video greeting. */
const WITH_GREETING = new Set(["kamennaya-vershina", "sertifikat"]);
export const hasGreeting = (slug: string) => WITH_GREETING.has(slug);

/** The variants on sale; a race sells only the map styles that suit its course. */
export function getVariants(slug: string, raceSlug?: string): Variant[] {
  const all = variants[slug] ?? [];
  const styles = slug === RACE_MAP && races.find((race) => race.slug === raceSlug)?.styles;
  return styles ? all.filter(({ id }) => styles.includes(id)) : all;
}

export const isMountainCertificate = (variantId: string | undefined) =>
  !!variantId && getVariants("sertifikat").some(({ id, gora }) => id === variantId && !!gora);

export const cheapest = (list: Variant[]): Variant | undefined =>
  list.reduce<Variant | undefined>((best, item) => (!best || item.price < best.price ? item : best), undefined);

/** "от 55 000 ₸" */
export function formatPrice({ price, priceFrom, unit }: Pick<Product, "price" | "priceFrom" | "unit">) {
  return `${priceFrom ? "от " : ""}${formatAmount(price)}${unit ? ` ${unit}` : ""}`;
}

/** Production time for when today's date is not known yet (server render). */
export function formatLeadTime(days: number) {
  if (days === 0) return "сразу";
  if (days === 1) return "1 день";
  if (days <= 4) return `${days} дня`;
  if (days >= 21) return "3–4 недели";
  if (days >= 10) return "10–14 дней";
  return `${days} дней`;
}

export const inputLabels: Record<ProductInput, string> = {
  gpx: "файл маршрута (GPX или ссылка Strava)",
  photo: "фото",
  logo: "логотип",
  text: "имя, дата или надпись",
  plate: "госномер или марка машины",
};
