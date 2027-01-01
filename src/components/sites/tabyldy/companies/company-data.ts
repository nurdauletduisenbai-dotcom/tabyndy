import { getPrice } from "../data/prices";

/** Smaller orders are made too, but priced one by one. */
export const MIN_BATCH = 10;

/** Price for one piece from 10, from 30 and from 100 pieces. */
type BatchPrices = [from10: number, from30: number, from100: number];

const batchPrices = (id: StaffGift["id"]): BatchPrices => [
  getPrice(`company.${id}.10`),
  getPrice(`company.${id}.30`),
  getPrice(`company.${id}.100`),
];

export interface StaffGift {
  id: "koza" | "kliker" | "birka";
  name: string;
  text: string;
  image: string;
  alt: string;
  prices: BatchPrices;
}

export const nameTag: StaffGift = {
  id: "birka",
  name: "Бирка с именем и логотипом",
  text: "Плоская бирка в два цвета. Логотип компании и имя человека.",
  image: "/sites/tabyldy/img/keychains/birka.jpg",
  alt: "Плоская двухцветная бирка с именем",
  get prices() {
    return batchPrices("birka");
  },
};

export const staffGifts: StaffGift[] = [
  {
    id: "koza",
    name: "Коза 2027 с именем",
    text: "Год Козы по лунному календарю: с 6 февраля 2027. Тело гнётся, на бирке имя.",
    image: "/sites/tabyldy/img/brelki/koza.jpg",
    alt: "Белая коза с оранжевыми рогами и копытами, на бирке имя",
    get prices() {
      return batchPrices("koza");
    },
  },
  {
    id: "kliker",
    name: "Кликер с инициалами",
    text: "Каждая буква на своей клавише, и каждая щёлкает. До 4 букв: инициалы или короткое имя.",
    image: "/sites/tabyldy/img/brelki/kliker.jpg",
    alt: "Брелок-кликер: три клавиши с буквами",
    get prices() {
      return batchPrices("kliker");
    },
  },
  nameTag,
];

export const batchLabels = ["10–29 шт", "30–99 шт", "от 100 шт"];

export function batchPrice([from10, from30, from100]: BatchPrices, quantity: number) {
  if (quantity >= 100) return from100;
  return quantity >= 30 ? from30 : from10;
}

export const holidays = [
  { name: "8 Марта", orderUntil: "2027-02-20" },
  { name: "Наурыз", orderUntil: "2027-03-01" },
  { name: "7 мая", orderUntil: "2027-04-20" },
];

export const UNDECIDED = "Нужна идея";

export const needs = [
  UNDECIDED,
  "Фигурки по фото",
  "Брелоки с именами",
  "Награды",
  "Таблички и логотип",
  "Упаковка",
  "Детали и серии",
  "Подарок руководителю",
];
