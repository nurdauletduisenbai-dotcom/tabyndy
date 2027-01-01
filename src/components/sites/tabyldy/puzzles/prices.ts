import { getPrice } from "../data/prices";
import { type BoxKind, getPlace, type PuzzlePlace, type PuzzleSetup } from "./places";

/*
 * The price of a puzzle is the size plus the extras for pieces, height and the box.
 * The fewest pieces and the low relief are in the price of the size.
 */

/** From the smallest size to the largest. */
const SIZES = ["s", "m", "l"];

const pricesOf = (kind: "country" | "place") => SIZES.map((size) => getPrice(`puzzle.${kind}.${size}`));

export const sizePrices = (place: PuzzlePlace) => pricesOf(place.kind === "country" ? "country" : "place");
export const cutExtra = (cut: number) => (cut === 0 ? 0 : getPrice(`puzzle.cut.${cut}`));
export const heightExtra = (height: number) => (height === 0 ? 0 : getPrice(`puzzle.height.${height}`));
export const boxExtra = (box: BoxKind) => getPrice(`puzzle.box.${box}`);

export const countryFrom = () => Math.min(...pricesOf("country"));
export const placesFrom = () => Math.min(...pricesOf("place"));
export const puzzlesFrom = () => Math.min(countryFrom(), placesFrom());

export const priceOf = ({ placeId, size, cut, height, box }: PuzzleSetup) =>
  sizePrices(getPlace(placeId))[size] + cutExtra(cut) + heightExtra(height) + (box ? boxExtra(box) : 0);
