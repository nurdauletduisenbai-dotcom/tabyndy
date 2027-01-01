const PALETTE = {
  white: "#efece4",
  black: "#202224",
  grey: "#8b9095",
  orange: "#e5600f",
  green: "#1f4031",
};

export type KeyringId = "yurta" | "shanyraq" | "gora" | "kliker" | "kpp" | "koza";

export interface KeyringColor {
  id: string;
  label: string;
  main: string;
  accent: string;
}

interface KeyringText {
  label: string;
  hint: string;
  min: number;
  max: number;
  sample: string;
  /** Keeps only what can be printed. */
  clean: (value: string) => string;
  /** Asked for when the order is placed without it. */
  missing: string;
}

export interface Keyring {
  id: KeyringId;
  slug: string;
  tab: string;
  hint: string;
  /** The button that sets the model in motion. */
  action: string;
  line: string;
  colors: KeyringColor[];
  text?: KeyringText;
}

const color = (id: string, label: string, main: keyof typeof PALETTE, accent: keyof typeof PALETTE) => ({
  id,
  label,
  main: PALETTE[main],
  accent: PALETTE[accent],
});

const printable = (value: string) =>
  value.toLocaleUpperCase("ru").replace(/[^A-ZА-ЯЁӘҒҚҢӨҰҮҺІ0-9 .&!?+’'№-]/g, "");

export const keyrings: Keyring[] = [
  {
    id: "yurta",
    slug: "brelok-yurta",
    tab: "Юрта",
    hint: "Нажмите на купол",
    action: "Щёлкнуть",
    line: "Купол нажимается целиком и щёлкает.",
    colors: [
      color("wo", "Белая с оранжевым", "white", "orange"),
      color("ko", "Чёрная с оранжевым", "black", "orange"),
      color("gw", "Зелёная с белым", "green", "white"),
    ],
  },
  {
    id: "shanyraq",
    slug: "brelok-shanyraq",
    tab: "Шаңырақ",
    hint: "Крутните пальцем",
    action: "Крутнуть",
    line: "Шаңырақ внутри двух колец, всё крутится в разные стороны.",
    colors: [
      color("o", "Оранжевый", "orange", "orange"),
      color("w", "Белый", "white", "white"),
      color("k", "Чёрный", "black", "black"),
      color("g", "Зелёный", "green", "green"),
    ],
  },
  {
    id: "gora",
    slug: "brelok-gora",
    tab: "Гора",
    hint: "Нажмите на вершину",
    action: "Щёлкнуть",
    line: "Рельеф вершины по карте высот. Нажимается и щёлкает.",
    colors: [color("wo", "Белая гора, оранжевая тропа", "white", "orange")],
    text: {
      label: "Надпись спереди",
      hint: "До 9 знаков: высота, дата или имя.",
      min: 0,
      max: 9,
      sample: "3680 М",
      clean: printable,
      missing: "До 9 знаков: высота, дата или имя.",
    },
  },
  {
    id: "kliker",
    slug: "brelok-kliker",
    tab: "Кликер",
    hint: "Нажмите на букву",
    action: "Щёлкнуть",
    line: "Каждая буква на своей клавише. Щёлкает каждая.",
    colors: [
      color("wo", "Белый с оранжевым", "white", "orange"),
      color("kw", "Чёрный с белым", "black", "white"),
      color("gw", "Зелёный с белым", "green", "white"),
      color("so", "Серый с оранжевым", "grey", "orange"),
    ],
    text: {
      label: "Ваши буквы",
      hint: "От 2 до 4: короткое имя или инициалы.",
      min: 2,
      max: 4,
      sample: "АЙЯ",
      clean: (value) => printable(value).replace(/ /g, ""),
      missing: "Сначала впишите от 2 до 4 букв.",
    },
  },
  {
    id: "kpp",
    slug: "brelok-kpp",
    tab: "Мини-КПП",
    hint: "Потяните рычаг",
    action: "Передача",
    line: "Рычаг ходит по шести передачам. Спереди номер машины.",
    colors: [
      color("ko", "Чёрная с оранжевым", "black", "orange"),
      color("wo", "Белая с оранжевым", "white", "orange"),
      color("gw", "Зелёная с белым", "green", "white"),
      color("so", "Серая с оранжевым", "grey", "orange"),
    ],
    text: {
      label: "Номер машины",
      hint: "До 8 знаков, как на номере.",
      min: 2,
      max: 10,
      sample: "777 KZT 02",
      clean: (value) => value.toUpperCase().replace(/[^A-ZА-Я0-9 ]/g, ""),
      missing: "Сначала впишите номер машины.",
    },
  },
  {
    id: "koza",
    slug: "brelok-koza",
    tab: "Коза 2027",
    hint: "Потяните козу",
    action: "Качнуть",
    line: "Символ 2027 года. Тело гнётся, на бирке имя.",
    colors: [
      color("wo", "Белая с оранжевым", "white", "orange"),
      color("ko", "Чёрная с оранжевым", "black", "orange"),
      color("so", "Серая с оранжевым", "grey", "orange"),
    ],
    text: {
      label: "Имя на бирке",
      hint: "До 8 букв.",
      min: 2,
      max: 8,
      sample: "АЙЯ",
      clean: printable,
      missing: "Сначала впишите имя, от 2 до 8 букв.",
    },
  },
];

export const keyringBySlug = (slug: string) => keyrings.find((keyring) => keyring.slug === slug);

export const posterOf = (id: KeyringId) => `/sites/tabyldy/brelki/poster_${id}.webp`;

/** Kazakh plates end with a two-digit region behind a divider: "777 KZT 02" → ["777 KZT", "02"]. */
export function splitPlate(plate: string): [number: string, region: string] {
  const text = plate.trim().replace(/\s+/g, " ");
  const match = text.match(/^(.*[A-ZА-Я])\s*(\d{2})$/);
  if (!match) return [text, ""];
  return [match[1].replace(/^(\d{3})\s*([A-ZА-Я]+)$/, "$1 $2"), match[2]];
}
