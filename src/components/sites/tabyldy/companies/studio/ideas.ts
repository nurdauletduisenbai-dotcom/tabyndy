export type ThingId =
  | "stapler" | "pens" | "person" | "duck" | "truck" | "building" | "dino" | "cup"
  | "cactus" | "tag" | "award" | "box" | "part" | "sign" | "heap";

export interface Idea {
  id: ThingId;
  label: string;
  note: string;
  /** Words that bring this thing up. */
  words: RegExp;
}

/** Checked in this order; the first match wins. */
const ideas: Idea[] = [
  {
    id: "stapler",
    label: "Степлер",
    note: "Корпус в ваших цветах, механизм внутри готовый.",
    words: /степлер/,
  },
  {
    id: "pens",
    label: "Стакан для ручек",
    note: "Любой формы: хоть башня, хоть ваш продукт.",
    words: /ручк|ручек|карандаш|органайзер|канцеляр/,
  },
  {
    id: "person",
    label: "Фигурка сотрудника",
    note: "По фото. У каждого своё лицо и своё имя.",
    words: /фигур|статуэт|человек|человеч|сотрудник|директор|начальник|босс|шеф|бюст|персонаж|коллег|команд/,
  },
  {
    id: "duck",
    label: "Уточка в каске",
    note: "Или любой другой талисман вашей компании.",
    words: /ут(к|оч|ён|ен)|талисман|маскот/,
  },
  {
    id: "truck",
    label: "Ваша машина",
    note: "Грузовик, фургон, экскаватор. В раскраске вашего парка.",
    words: /грузов|машин|фургон|фура|камаз|трактор|экскаватор|автопарк|автобус/,
  },
  {
    id: "building",
    label: "Макет офиса",
    note: "Офис, завод, жилой комплекс. По чертежам или фото.",
    words: /здани|офис|завод|макет|дом(?!к)|жк|квартал|архитект|склад|магазин/,
  },
  {
    id: "dino",
    label: "Динозавр",
    note: "Да, и его тоже. С вашим логотипом на животе.",
    words: /дино|дракон|ящер/,
  },
  {
    id: "cup",
    label: "Кубок",
    note: "Для турнира, хакатона или лучшего отдела.",
    words: /кубок|кубк|трофе|чемпион/,
  },
  {
    id: "cactus",
    label: "Кашпо",
    note: "Под живое растение, с логотипом на горшке.",
    words: /кактус|кашпо|горш|растени|цвет(ок|оч)/,
  },
  {
    id: "tag",
    label: "Брелоки с именами",
    note: "Логотип общий, имя у каждого своё.",
    words: /брел|бирк|жетон/,
  },
  {
    id: "award",
    label: "Награды",
    note: "Имя и номинация на каждой свои.",
    words: /наград|стел[аыу]|номинац|приз/,
  },
  {
    id: "box",
    label: "Упаковка",
    note: "По размеру вашего товара, логотип на крышке.",
    words: /короб|упаков|шкатул|футляр/,
  },
  {
    id: "part",
    label: "Деталь или корпус",
    note: "По файлу, образцу или фото.",
    words: /детал|корпус|крепеж|крепёж|креплен|держател|запчаст|шестер|прибор/,
  },
  {
    id: "sign",
    label: "Табличка",
    note: "На стойку, стол или витрину.",
    words: /таблич|вывеск|логотип|стенд/,
  },
  {
    id: "heap",
    label: "Какашка",
    note: "Проверяете нас? Сделаем и её, с вашим логотипом.",
    words: /какаш|какуля|говн|пукл/,
  },
];

const exampleOrder: ThingId[] = [
  "person", "stapler", "building", "duck", "award", "truck", "tag",
  "cup", "pens", "box", "dino", "part", "cactus", "sign",
];

/** Things offered under the field; the rest have to be guessed. */
export const examples = exampleOrder.flatMap((id) => ideas.filter((idea) => idea.id === id));

const WEAPONS =
  /пистолет|оруж|винтовк|ружь|ружё|пулем|пулём|патрон|гранат[аыу]|глушител|кастет|взрывч|бомб/;

export const findIdeaById = (id: string | null) => ideas.find((idea) => idea.id === id);

export interface IdeaAnswer {
  kind: "any" | "known" | "other" | "refused";
  /** What to show on the stage: one thing, or a mix of all. */
  item: ThingId | "mix";
  note: string;
}

export function answerIdea(text: string): IdeaAnswer {
  const words = text.trim().toLowerCase();
  if (!words) {
    return { kind: "any", item: "mix", note: "Это просто примеры. Напишите своё, и мы это сделаем." };
  }
  if (WEAPONS.test(words)) {
    return {
      kind: "refused",
      item: "mix",
      note: "Оружие и его копии не печатаем. Почти всё остальное можно.",
    };
  }
  const idea = ideas.find((item) => item.words.test(words));
  if (idea) return { kind: "known", item: idea.id, note: idea.note };
  return {
    kind: "other",
    item: "mix",
    note: "Сделаем и это. Показать в 3D пока не можем: пришлите фото или описание, ответим макетом.",
  };
}
