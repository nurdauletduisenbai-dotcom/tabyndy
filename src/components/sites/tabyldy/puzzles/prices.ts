import { type BoxKind, getPlace, type PuzzlePlace, type PuzzleSetup } from "./places";

/*
 * All puzzle prices, in tenge. Change them here: the page, the order form and the texts follow.
 * The price is the size plus the extras for pieces, height and the box.
 */

/** From the smallest size to the largest, with the fewest pieces and the low relief. */
const COUNTRY_SIZES = [18_000, 28_000, 48_000];
const PLACE_SIZES = [15_000, 22_000, 35_000];

export const CUT_EXTRA = [0, 2_000, 4_000, 7_000];
export const HEIGHT_EXTRA = [0, 2_000, 5_000];
export const BOX_EXTRA: Record<BoxKind, number> = { karton: 2_000, plastik: 7_000 };

export const COUNTRY_FROM = COUNTRY_SIZES[0];
export const PUZZLE_FROM = PLACE_SIZES[0];

export const sizePrices = (place: PuzzlePlace) => (place.kind === "country" ? COUNTRY_SIZES : PLACE_SIZES);

export const priceOf = ({ placeId, size, cut, height, box }: PuzzleSetup) =>
  sizePrices(getPlace(placeId))[size] + CUT_EXTRA[cut] + HEIGHT_EXTRA[height] + (box ? BOX_EXTRA[box] : 0);
