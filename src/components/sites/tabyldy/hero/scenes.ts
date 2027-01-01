export type SceneKey = "wall" | "shelf" | "frame" | "table" | "pocket";

/** Who the gift is for, in the order the headline cycles through: him, her, you, them. */
type PerPerson = [him: string, her: string, you: string, them: string];

export interface Scene {
  key: SceneKey;
  place: string;
  product: string;
  first: PerPerson;
  second: PerPerson;
  /** Person shown until the visitor makes a choice (index into PerPerson). */
  person: number;
}

const same = (word: string): PerPerson => [word, word, word, word];

export const scenes: Scene[] = [
  {
    key: "wall",
    place: "На стене",
    product: "relief-trassy-s-medalyu",
    first: ["Его", "Её", "Ваш", "Их"],
    second: same("финиш"),
    person: 0,
  },
  {
    key: "shelf",
    place: "На полке",
    product: "relief-vershiny",
    first: ["Его", "Её", "Ваши", "Их"],
    second: same("горы"),
    person: 1,
  },
  {
    key: "frame",
    place: "В рамке",
    product: "relief-znachimogo-mesta",
    first: ["Его", "Её", "Ваше", "Их"],
    second: same("место"),
    person: 3,
  },
  {
    key: "table",
    place: "На столе",
    product: "figurka-po-foto",
    first: ["Он", "Она", "Вы", "Они"],
    second: ["сам", "сама", "сами", "сами"],
    person: 0,
  },
  {
    key: "pocket",
    place: "В кармане",
    product: "brelok-koza",
    first: ["Его", "Её", "Ваше", "Их"],
    second: ["имя", "имя", "имя", "имена"],
    person: 2,
  },
];

export const sampleNames: PerPerson = ["Ержан", "Айгерим", "ваше имя", "Асель и Данияр"];

const personByRecipient: Record<string, number | undefined> = {
  dad: 0,
  mom: 1,
  grand: 1,
  self: 2,
  couple: 3,
};

export const personFor = (recipient: string) => personByRecipient[recipient];
