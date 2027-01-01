export interface EngravingField {
  label: string;
  hint: string;
  max: number;
  sample: string;
  clean: (value: string) => string;
}

const engravable = (value: string) =>
  value.toLocaleUpperCase("ru").replace(/[^A-ZА-ЯЁӘҒҚҢӨҰҮҺІ0-9 .&!?+’'№-]/g, "");

/** Keyrings with something written on them have their own field in the order dialog. */
export const engravingFields: Record<string, EngravingField | undefined> = {
  "brelok-gora": {
    label: "Надпись спереди",
    hint: "До 9 знаков: высота, дата или имя.",
    max: 9,
    sample: "3680 М",
    clean: engravable,
  },
  "brelok-kliker": {
    label: "Ваши буквы",
    hint: "От 2 до 4: короткое имя или инициалы.",
    max: 4,
    sample: "АЙЯ",
    clean: (value) => engravable(value).replace(/ /g, ""),
  },
  "brelok-kpp": {
    label: "Номер машины",
    hint: "До 8 знаков, как на номере.",
    max: 10,
    sample: "777 KZT 02",
    clean: (value) => value.toUpperCase().replace(/[^A-ZА-Я0-9 ]/g, ""),
  },
  "brelok-koza": {
    label: "Имя на бирке",
    hint: "До 8 букв.",
    max: 8,
    sample: "АЙЯ",
    clean: engravable,
  },
};
