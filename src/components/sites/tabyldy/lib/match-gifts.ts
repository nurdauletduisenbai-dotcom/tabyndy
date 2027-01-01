import { budgets, type GiftQuery, type HobbyId, hobbyIds } from "../data/gift-answers";
import weightsJson from "../data/gift-weights.json";
import { occasionDate, occasions, type OccasionId, type RecipientId } from "../data/occasions";
import { cheapest, getVariants, isMountainCertificate, type Product, products, type Variant } from "../data/products";
import { daysBetween, parseIso, readyDate } from "./dates";

/** How well a product suits people, hobbies and occasions, from 0 to 3. */
interface GiftWeight {
  who: Record<string, number | undefined>;
  loves: Record<string, number | undefined>;
  occ: Record<string, number | undefined>;
  /** Suits anyone, whatever they are into. */
  all?: boolean;
  why: {
    base: string;
    who?: Record<string, string | undefined>;
    loves?: Record<string, string | undefined>;
    occ?: Record<string, string | undefined>;
  };
  need: string;
}

const weights = weightsJson as unknown as Record<string, GiftWeight | undefined>;

/** Occasions specific enough that a gift made for them needs no hobby to fit. */
const SPECIFIC = new Set(["toi", "baby", "home", "newcar", "finish", "school", "nauryz"]);

/** Margin for products whose term is only agreed in chat. */
const CHAT_MARGIN_DAYS = 14;
/** A hobby counts from this weight up. */
const FITS_HOBBY = 2;
const OVER_BUDGET = 1.6;

export interface GiftMatch {
  product: Product;
  variant?: Variant;
  price: number;
  /** Dearer variants exist too, so the price reads "от". */
  from: boolean;
  why: string;
  need: string;
  /** Null when the term is agreed in chat or the gift arrives at once. */
  ready: Date | null;
  instant: boolean;
  /** Ready on the very day or a day before. */
  tight: boolean;
  /** Made for one of the chosen hobbies. */
  exact: boolean;
  score: number;
}

export interface GiftResults {
  list: GiftMatch[];
  over: GiftMatch[];
  late: GiftMatch[];
  /** On time only if the workshop confirms it in chat. */
  unsure: GiftMatch[];
  /** Gifts for a particular hobby, when none was named. */
  hobby: GiftMatch[];
  certificate: GiftMatch | null;
  due: Date | null;
}

export function dueDate({ by, when }: Pick<GiftQuery, "by" | "when">, today: Date | null): Date | null {
  if (!today) return null;
  const date = parseIso(by) ?? (when ? (occasionDate(when, today)?.date ?? null) : null);
  return date && daysBetween(today, date) >= 0 ? date : null;
}

const isPet = (hobby?: HobbyId) => hobby === "dog" || hobby === "cat";

/** Variants that make sense for this person and hobby: a pet figure only for pet people, and so on. */
function variantsFor(product: Product, who: RecipientId | undefined, hobby?: HobbyId): Variant[] {
  const all = getVariants(product.slug);
  if (product.slug === "figurka-po-foto" && who === "couple") {
    return all.filter(({ id }) => id === (isPet(hobby) ? "pet" : "pair"));
  }
  if (product.group === "cert") return all.filter(({ gora }) => !gora);
  return all.filter(({ id }) => {
    if (id === "pair") return false;
    if (id === "pet") return isPet(hobby);
    return product.slug !== "medalnica-imennaya" || id !== "kid" || who === "kid";
  });
}

interface Offer {
  variant?: Variant;
  price: number;
  from: boolean;
  /** The dearest option within the budget. */
  dearest: number;
}

function offerWithin(product: Product, variants: Variant[], min: number, max: number): Offer | null {
  if (!variants.length) {
    const { price, priceFrom } = product;
    return price >= min && price <= max ? { price, from: !!priceFrom, dearest: price } : null;
  }
  const affordable = variants.filter(({ price }) => price >= min && price <= max);
  if (!affordable.length) return null;
  const special = ["pet", "pair", "kid"].map((id) => affordable.find((item) => item.id === id)).find(Boolean);
  const variant = special ?? cheapest(affordable)!;
  return {
    variant,
    price: variant.price,
    from: !special && variants.some(({ price }) => price > variant.price),
    dearest: Math.max(...affordable.map(({ price }) => price)),
  };
}

/** The chosen hobby this product suits best. */
function bestHobby(weight: GiftWeight, loves: HobbyId[]) {
  let best: { id: HobbyId; weight: number } | null = null;
  for (const id of loves) {
    const value = weight.loves[id] ?? 0;
    if (value >= FITS_HOBBY && value > (best?.weight ?? 0)) best = { id, weight: value };
  }
  return best;
}

function reasonFor({ why }: GiftWeight, query: GiftQuery, hobby: HobbyId | undefined, variant?: Variant) {
  if (variant?.id === "pair" && why.who?.couple) return why.who.couple;
  const occasion = query.when && occasions[query.when].weight;
  const isPersonFigure =
    isPet(hobby) && !!variant && variant.id !== "pet" && getVariants("figurka-po-foto").includes(variant);
  const forHobby = hobby && !isPersonFigure ? why.loves?.[hobby] : undefined;
  return forHobby || (occasion && why.occ?.[occasion]) || (query.who && why.who?.[query.who]) || why.base;
}

/** The best gift first, then the rest by score, without long runs from one group near the top. */
function spreadGroups(sorted: GiftMatch[]) {
  const list: GiftMatch[] = [];
  const left = [...sorted];
  const firstReady = left.findIndex(({ product }) => !product.soon);
  if (firstReady > 0) list.push(...left.splice(firstReady, 1));
  while (left.length) {
    const recent = (group: string) => list.slice(-3).filter(({ product }) => product.group === group).length;
    let next = 0;
    if (list.length && list.length < 5) {
      const other = left.findIndex(
        ({ score, product }) =>
          left[0].score - score <= 4 && recent(product.group) < recent(left[0].product.group),
      );
      if (other > 0) next = other;
    }
    list.push(...left.splice(next, 1));
  }
  return list;
}

const byScore = (a: GiftMatch, b: GiftMatch) => b.score - a.score || a.product.price - b.product.price;

/** Sorts the whole catalogue by the visitor's answers. */
export function matchGifts(query: GiftQuery, today: Date | null): GiftResults {
  const due = dueDate(query, today);
  const { min, max } = budgets[query.budget ?? "any"];
  const { who, loves, when } = query;
  const fits: GiftMatch[] = [];
  const over: GiftMatch[] = [];
  const late: GiftMatch[] = [];
  const unsure: GiftMatch[] = [];
  const hobbyOnly: GiftMatch[] = [];
  let certificate: GiftMatch | null = null;

  for (const product of products) {
    const weight = weights[product.slug];
    if (!weight) continue;
    const isCertificate = product.group === "cert";
    const personWeight = who ? (weight.who[who] ?? 0) : 1;
    if (!isCertificate && personWeight === 0) continue;

    const occasion = when && occasions[when].weight;
    const occasionWeight = occasion ? (weight.occ[occasion] ?? 0) : 0;
    const suitsAnyone = !!weight.all || (occasionWeight === 3 && !!occasion && SPECIFIC.has(occasion));
    const hobby = bestHobby(weight, loves);
    if (!isCertificate && loves.length && !hobby && !suitsAnyone) continue;
    const needsHobby = !isCertificate && !loves.length && !suitsAnyone;
    if (needsHobby && !Object.values(weight.loves).some((value) => (value ?? 0) >= FITS_HOBBY)) continue;

    const variants = variantsFor(product, who, hobby?.id);
    const within = offerWithin(product, variants, min, max);
    const offer =
      within ?? (max === Infinity ? null : offerWithin(product, variants, max + 1, OVER_BUDGET * max));
    if (!offer) continue;
    const { variant, price, from, dearest } = offer;

    const byChat = !!(variant?.when ?? product.when);
    const instant = product.leadDays === 0 && !isMountainCertificate(variant?.id);
    const finished = today ? readyDate(product.leadDays, today) : null;
    const spare = due && finished ? daysBetween(finished, due) : null;
    const inTime = instant || spare === null || spare >= (byChat ? CHAT_MARGIN_DAYS : 0);
    const maybeInTime = !inTime && byChat && spare !== null && spare >= 0;

    const loveWeight = hobby?.weight ?? 0;
    const allLoves = loves.reduce((sum, id) => sum + (weight.loves[id] ?? 0), 0);
    const match: GiftMatch = {
      product,
      variant,
      price,
      from,
      why: reasonFor(weight, query, hobby?.id, variant),
      need: variant?.id === "pet" ? "Нужно фото питомца: мордочка и окрас." : weight.need,
      ready: instant || byChat ? null : finished,
      instant,
      tight: !instant && !byChat && spare !== null && spare >= 0 && spare <= 1,
      exact: loveWeight >= FITS_HOBBY,
      score:
        2 * personWeight +
        4 * loveWeight +
        Math.max(0, allLoves - loveWeight) +
        1.5 * occasionWeight +
        (Number.isFinite(max) ? 2.5 * Math.min(1, dearest / max) : 0) -
        (loves.length && loveWeight === 0 ? 5 : 0) -
        (product.soon ? 2 : 0) -
        (byChat && due ? 2 : 0),
    };

    if (isCertificate) {
      if (within) certificate = match;
    } else if (!within) {
      if (inTime && !needsHobby) over.push(match);
    } else if (needsHobby) {
      if (inTime) hobbyOnly.push(match);
    } else {
      (inTime ? fits : maybeInTime ? unsure : late).push(match);
    }
  }

  hobbyOnly.sort(byScore);
  // With nothing general on time, gifts for a particular hobby are offered instead.
  if (!fits.length) fits.push(...hobbyOnly.splice(0));
  return {
    list: spreadGroups(fits.sort(byScore)),
    over: over.sort(byScore).slice(0, 3),
    late: late.sort(byScore),
    unsure: unsure.sort(byScore),
    hobby: hobbyOnly,
    certificate,
    due,
  };
}

/** How many gifts fit and can be made in time. */
export const countGifts = (query: GiftQuery, today: Date) => matchGifts(query, today).list.length;

/** Hobbies worth asking about: at least one ready product is made for them. */
export function hobbiesFor(who?: RecipientId, when?: OccasionId): HobbyId[] {
  if (when && occasions[when].ownThing) return [];
  return hobbyIds.filter((hobby) =>
    products.some(({ slug, soon }) => {
      const weight = weights[slug];
      return !soon && !!weight && (weight.loves[hobby] ?? 0) >= FITS_HOBBY && (!who || (weight.who[who] ?? 0) > 0);
    }),
  );
}
