export type PlaceGroup = "kz" | "gory" | "goroda";
export type Level = 0 | 1 | 2;
export type CutIndex = 0 | 1 | 2 | 3;
export type BoxKind = "karton" | "plastik";

export interface PuzzlePlace {
  id: string;
  name: string;
  /** One short line: a height, a country or a sight. */
  fact: string;
  /** Filters of the gallery it shows up in. */
  groups: PlaceGroup[];
  kind: "country" | "mountain" | "city";
  /** Height of the relief as a share of the width: low, medium, high. */
  relief: [number, number, number];
}

const MOUNTAIN: PuzzlePlace["relief"] = [0.12, 0.19, 0.28];
const CITY: PuzzlePlace["relief"] = [0.07, 0.12, 0.18];

export const places: PuzzlePlace[] = [
  { id: "kazakhstan", name: "Казахстан", fact: "Вся страна с рельефом", groups: ["kz"], kind: "country", relief: [0.018, 0.034, 0.06] },
  { id: "astana", name: "Астана", fact: "Левый берег и Байтерек", groups: ["kz", "goroda"], kind: "city", relief: CITY },
  { id: "almaty", name: "Алматы", fact: "Центр города", groups: ["kz", "goroda"], kind: "city", relief: CITY },
  { id: "khan-tengri", name: "Хан-Тенгри", fact: "7010 м, Казахстан", groups: ["kz", "gory"], kind: "mountain", relief: MOUNTAIN },
  { id: "everest", name: "Эверест", fact: "8849 м, Непал и Китай", groups: ["gory"], kind: "mountain", relief: MOUNTAIN },
  { id: "fuji", name: "Фудзияма", fact: "3776 м, Япония", groups: ["gory"], kind: "mountain", relief: MOUNTAIN },
  { id: "matterhorn", name: "Маттерхорн", fact: "4478 м, Швейцария и Италия", groups: ["gory"], kind: "mountain", relief: MOUNTAIN },
  { id: "kilimanjaro", name: "Килиманджаро", fact: "5895 м, Танзания", groups: ["gory"], kind: "mountain", relief: MOUNTAIN },
  { id: "mont-blanc", name: "Монблан", fact: "4806 м, Франция и Италия", groups: ["gory"], kind: "mountain", relief: MOUNTAIN },
  { id: "paris", name: "Париж", fact: "Эйфелева башня и Сена", groups: ["goroda"], kind: "city", relief: CITY },
  { id: "new-york", name: "Нью-Йорк", fact: "Нижний Манхэттен", groups: ["goroda"], kind: "city", relief: CITY },
  { id: "dubai", name: "Дубай", fact: "Бурдж-Халифа", groups: ["goroda"], kind: "city", relief: [0.1, 0.18, 0.27] },
  { id: "london", name: "Лондон", fact: "Сити и Тауэрский мост", groups: ["goroda"], kind: "city", relief: CITY },
];

export const getPlace = (id: string) => places.find((place) => place.id === id) ?? places[0];

interface Shape {
  /** Width to depth. */
  aspect: number;
  /** Widths on offer, in millimetres. */
  widths: [number, number, number];
  cuts: { file: string; pieces: number }[];
}

const COUNTRY: Shape = {
  aspect: 1.78588,
  widths: [240, 330, 450],
  cuts: [
    { file: "kazakhstan-9", pieces: 27 },
    { file: "kazakhstan-14", pieces: 67 },
    { file: "kazakhstan-20", pieces: 128 },
    { file: "kazakhstan-28", pieces: 244 },
  ],
};

const SQUARE: Shape = {
  aspect: 1,
  widths: [150, 200, 280],
  cuts: [
    { file: "square-5", pieces: 25 },
    { file: "square-8", pieces: 64 },
    { file: "square-11", pieces: 121 },
    { file: "square-15", pieces: 225 },
  ],
};

export const shapeOf = (place: PuzzlePlace) => (place.kind === "country" ? COUNTRY : SQUARE);

/** Thickness of a piece under the relief, in millimetres. */
export const BASE_MM = 4;

export interface PuzzleSetup {
  placeId: string;
  cut: CutIndex;
  size: Level;
  height: Level;
  box: BoxKind | null;
  /** What is written on the box; empty for the name of the place. */
  boxText: string;
}

export const FIRST_SETUP: PuzzleSetup = {
  placeId: "kazakhstan",
  cut: 2,
  size: 1,
  height: 1,
  box: null,
  boxText: "",
};

/** Each size takes one more cut than the one before; finer pieces would be under 14 mm. */
export const largestCut = (size: Level) => (size + 1) as CutIndex;
export const smallestSize = (cut: CutIndex) => Math.max(0, cut - 1) as Level;

const centimetres = (mm: number) => Math.round(mm / 10);

export function describe(setup: PuzzleSetup) {
  const place = getPlace(setup.placeId);
  const { aspect, widths, cuts } = shapeOf(place);
  const width = widths[setup.size];
  return {
    place,
    width,
    depth: width / aspect,
    pieces: cuts[setup.cut].pieces,
    size: `${centimetres(width)} × ${centimetres(width / aspect)} см`,
    /** From the table to the highest point. */
    totalMm: Math.round(width * place.relief[setup.height]) + BASE_MM,
    boxText: setup.boxText.trim() || place.name,
  };
}
