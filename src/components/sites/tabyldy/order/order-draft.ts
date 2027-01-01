import { engravingFields } from "../data/engraving-fields";
import { occasions, isOccasion } from "../data/occasions";
import { getPrice, priceText } from "../data/prices";
import {
  cheapest,
  formatPrice,
  getProduct,
  getVariants,
  inputLabels,
  type Product,
  type ProductInput,
  type Variant,
} from "../data/products";
import { addDays, formatDay, isDayOff, parseIso, readyDate } from "../lib/dates";
import { NAME_MAX } from "../lib/stored-answers";
import { withFullStop } from "../lib/typography";
import type { OrderPart, OrderRequest } from "./order-context";

export type Step = "product" | "delivery" | "summary" | "done";
export type DeliveryId = "pickup" | "courier" | "post";

export const stepTitles: Record<Step, string> = {
  product: "Что сделать",
  delivery: "Когда",
  summary: "Ваш заказ",
  done: "Заявка",
};

export const deliveries: { id: DeliveryId; label: string; text: string }[] = [
  { id: "pickup", label: "Самовывоз в Астане, 0 ₸", text: "Самовывоз в Астане" },
  {
    id: "courier",
    get label() {
      return `Курьер по Астане, от ${priceText("delivery.courier")}`;
    },
    text: "Курьер по Астане",
  },
  {
    id: "post",
    get label() {
      return `Казпочта, от ${priceText("delivery.post")}`;
    },
    text: "Казпочта",
  },
];

const POST_DAYS = 4;

/** What the visitor fills in inside the dialog. */
export interface OrderDraft {
  /** What the page asked for. It counts only while the visitor keeps the same product. */
  request: OrderRequest;
  product: string;
  variantId?: string;
  /** Extra detail on a certificate's mountain: null when switched off. */
  customDetail: string | null;
  delivery: DeliveryId;
  city: string;
  files: File[];
  phone: string;
  buyer: string;
  agreed: boolean;
}

export const newDraft = (request: OrderRequest): OrderDraft => ({
  request,
  product: request.product,
  variantId: request.variant,
  customDetail: request.customDetail ?? null,
  delivery: "pickup",
  city: "",
  files: request.files ?? [],
  phone: "",
  buyer: "",
  agreed: false,
});

/** Answers shared with the rest of the page. */
export interface SharedAnswers {
  name: string;
  by: string;
  when: string;
}

export interface OrderRow {
  label: string;
  value: string;
}

export interface Order {
  product: Product;
  variants: Variant[];
  variant?: Variant;
  isCertificate: boolean;
  /** A certificate for a mountain, as opposed to a sum of money. */
  forMountain: boolean;
  /** The certificate was chosen on its page, so the dialog offers no other product. */
  fixedCertificate: boolean;
  /** Things put together on the page, shown in place of the choices. */
  parts: OrderPart[];
  /** Text already set on the page, shown in place of the name field. */
  inscription?: string;
  customDetail: string | null;
  steps: Step[];
  price: string;
  engraving: { label: string; hint: string; max: number; placeholder?: string; value: string };
  /** Shown instead of a date when the term is agreed by hand. */
  term?: string;
  ready: Date | null;
  /** The ready date, or the day the parcel arrives when it goes by post. */
  arrives: Date | null;
  due: Date | null;
  tooLate: boolean;
  occasion: string;
  fileHint: string;
  rows: OrderRow[];
  message: string;
}

const FILE_INPUTS: ProductInput[] = ["gpx", "photo", "logo"];

export const withCustomDetail = (variant: Variant, customDetail: string | null) => ({
  price: variant.price + (customDetail === null ? 0 : getPrice("sertifikat.detail")),
  priceFrom: customDetail !== null,
});

/** "от 34 000 ₸" when some of the prices are still to be agreed. */
export function formatTotal(parts: OrderPart[]) {
  const known = parts.flatMap(({ price }) => price ?? []);
  if (!known.length) return "Скажем в чате";
  return formatPrice({ price: known.reduce((sum, price) => sum + price, 0), priceFrom: known.length < parts.length });
}

/** One row per thing; several things also show what each of them costs. */
function partRows(parts: OrderPart[]): OrderRow[] {
  if (parts.length === 1) return [{ label: "Что делаем", value: `${parts[0].name}, ${parts[0].text}` }];
  return parts.map((part, index) => ({
    label: `Вещь ${index + 1}`,
    value: `${part.name}, ${part.text}: ${part.price === null ? "цену скажем в чате" : formatPrice({ price: part.price })}`,
  }));
}

function engravingOf(product: Product, isCertificate: boolean, name: string): Order["engraving"] {
  const field = engravingFields[product.slug];
  if (isCertificate) {
    return { label: "Для кого сертификат?", hint: "Впишем имя в сертификат.", max: NAME_MAX, value: name };
  }
  if (field) {
    const max = Math.min(field.max, NAME_MAX);
    return {
      label: field.label,
      hint: field.hint,
      max,
      placeholder: field.sample,
      value: field.clean(name).slice(0, max),
    };
  }
  return {
    label: "Что написать на вещи?",
    hint: `Имя или короткая надпись, до ${NAME_MAX} знаков. Проверим написание на превью.`,
    max: NAME_MAX,
    value: name,
  };
}

/** Works out everything the dialog shows from the draft, the shared answers and today's date. */
export function describeOrder(draft: OrderDraft, shared: SharedAnswers, today: Date | null): Order {
  const product = getProduct(draft.product);
  const request = draft.product === draft.request.product ? draft.request : null;
  const variants = getVariants(product.slug, request?.race);
  const variant = variants.find(({ id }) => id === draft.variantId) ?? cheapest(variants);
  const isCertificate = product.group === "cert";
  const forMountain = isCertificate && !!variant?.gora;
  const customDetail = forMountain ? draft.customDetail : null;
  const isDigital = isCertificate && product.leadDays === 0 && !variant?.card;

  const term = variant?.when ?? product.when ?? request?.when;
  const ready = today && !term ? readyDate(product.leadDays, today) : null;
  let arrives = ready;
  if (ready && draft.delivery === "post") {
    arrives = addDays(ready, POST_DAYS);
    while (isDayOff(arrives)) arrives = addDays(arrives, 1);
  }

  const asked = parseIso(shared.by);
  const due = asked && (!today || asked >= today) ? asked : null;
  const isPast = !!asked && !due;
  const tooLate = !isDigital && !!due && !!arrives && due < arrives;
  const occasion = isOccasion(shared.when) && !isPast ? occasions[shared.when].label : "";

  const parts = request?.parts ?? [];
  let price = variant ? formatPrice(withCustomDetail(variant, customDetail)) : formatPrice(product);
  if (parts.length) price = formatTotal(parts);
  const engraving = engravingOf(product, isCertificate, shared.name);
  const engravingName = isCertificate ? "Для кого" : (engravingFields[product.slug]?.label ?? "Имя на вещи");

  let delivery = "Пришлём в WhatsApp";
  if (!isDigital) {
    delivery = deliveries.find(({ id }) => id === draft.delivery)?.text ?? "";
    if (draft.delivery === "post" && draft.city) delivery += `, ${draft.city}`;
  }

  const wishes: OrderRow[] = (request?.details ?? [])
    .map(({ label, value }) => ({ label, value: value.trim() }))
    .filter(({ value }) => value);
  const note = request?.note?.trim();
  if (note) wishes.push(noteRow(note));

  const neededBy = !isDigital && due ? formatDay(due) : "";
  let things: OrderRow[] = [{ label: "Вещь", value: product.name }];
  if (parts.length) things = partRows(parts);
  else if (isCertificate && variant) {
    things = [{ label: "Сертификат", value: variant.gora ? `На гору ${variant.gora}` : variant.label }];
  }
  const rows: (OrderRow | false)[] = [
    ...things,
    !isCertificate && !!variant && { label: "Вариант", value: variant.label },
    forMountain && { label: "Как вручить", value: variant?.card ? "В картхолдере" : "Пришлём в WhatsApp" },
    customDetail !== null && { label: "Своя деталь", value: customDetail.trim() || "Расскажу в чате" },
    !parts.length && {
      label: isCertificate ? "Для кого" : "Надпись",
      value: request?.inscription || engraving.value || "Скажу в чате",
    },
    ...wishes,
    !!neededBy && { label: "Нужно к", value: neededBy + (tooLate ? ", спросим, успеваем ли" : "") },
    !!occasion && { label: "Повод", value: occasion },
    draft.files.length > 0 && { label: "Файлы", value: draft.files.map(({ name }) => name).join(", ") },
    { label: "Получить", value: delivery },
    { label: "Итого", value: price },
  ];

  const order: Order = {
    product,
    variants,
    variant,
    isCertificate,
    forMountain,
    fixedCertificate: isCertificate && !!request?.variant,
    parts,
    inscription: request?.inscription,
    customDetail,
    steps: isDigital ? ["product", "summary"] : ["product", "delivery", "summary"],
    price,
    engraving,
    term,
    ready,
    arrives,
    due,
    tooLate,
    occasion,
    fileHint: product.inputs
      .filter((input) => FILE_INPUTS.includes(input))
      .map((input) => inputLabels[input])
      .join(", "),
    rows: rows.filter((row) => row !== false),
    message: "",
  };

  const sentences = [
    "Здравствуйте!",
    isCertificate && variant
      ? `Хочу подарить сертификат ${certificateInWords(variant)}.`
      : `Хочу заказать: ${parts.length ? "" : product.name}${variant ? ` (${variant.label})` : ""}${partsInWords(parts)}.`,
    customDetail !== null && `Своя деталь: ${customDetail.trim() || "напишу в чате"}.`,
    (forMountain || parts.length > 0) && `Итого: ${price}.`,
    !request?.inscription && !parts.length && `${engravingName}: ${engraving.value || "напишу в чате"}.`,
    ...wishes.map(({ label, value }) => withFullStop(label === NOTE_LABEL ? value : `${label}: ${value}`)),
    !!occasion && `Повод: ${occasion}.`,
    !!neededBy &&
      (tooLate && arrives
        ? `Нужно к ${neededBy}, на сайте срок ${formatDay(arrives)}. Можно ли успеть?`
        : `Нужно к ${neededBy}.`),
    isDigital ? "Пришлите в WhatsApp." : `${delivery}.`,
    draft.files.length > 0 && "Файлы пришлю в чат.",
  ];
  return { ...order, message: sentences.filter(Boolean).join(" ") };
}

const partsInWords = (parts: OrderPart[]) => parts.map(({ name, text }) => `${name}, ${text}`).join("; ");

const NOTE_LABEL = "Пожелания";

/** "Логотип: внутри" becomes a row of its own, any other text goes under "Пожелания". */
function noteRow(note: string): OrderRow {
  const colon = note.indexOf(": ");
  return colon < 0
    ? { label: NOTE_LABEL, value: note }
    : { label: note.slice(0, colon), value: note.slice(colon + 2) };
}

const certificateInWords = ({ gora, card, label }: Variant) =>
  gora ? `на гору ${gora}, ${card ? "с картхолдером" : "электронный"}` : label.replace(/^Н/, "н");
