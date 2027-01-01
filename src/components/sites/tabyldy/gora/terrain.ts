import type { LonLat, PeakFrame } from "../data/peaks";
import type { Pick, RouteFacts } from "./pick";
import { climbOf, highestIndex, lengthKm, metresPerDegree } from "./track";

/** Height samples along each side of the model. */
export const GRID = 361;
/** Side of the mountain, in millimetres. All model units are millimetres. */
export const SIDE = 120;
export const CELL = SIDE / (GRID - 1);

/** Open elevation tiles of the whole world, 256 points a side. */
const TILES = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium";
const TILE = 256;
const MAX_ZOOM = 13;
/** Kilometres a tile may cover, per kilometre of the map: keeps the number of tiles low. */
const TILE_SPREAD = 2.6;

const MIN_KM = 5;
const MAX_KM = 260;
/** Peaks above this get a wider cut. */
const HIGH_PEAK_M = 5500;
const FLAT_M = 120;
const MAX_ROUGH_SHARE = 0.008;

export type TerrainProblem = "big" | "rough";

export class TerrainError extends Error {
  constructor(readonly problem: TerrainProblem) {
    super(`This terrain cannot be shown: ${problem}`);
  }
}

export interface Terrain {
  frame: PeakFrame;
  /** Metres above sea level on the model's grid, the first row at the back. */
  metres: Float32Array;
  route: LonLat[] | null;
  facts: RouteFacts | null;
  /** Too level for a mountain. */
  isFlat: boolean;
}

export const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** Turns the map so that the chosen side faces the viewer. */
const FACING: Record<PeakFrame["front"], [number, number]> = { S: [0, 1], N: [0, -1], E: [-1, 0], W: [1, 0] };
const FRONTS = ["N", "E", "W", "S"] as const;

export const metresPerMm = ({ km }: { km: number }) => (1000 * km) / SIDE;

/** Place on the map to millimetres on the model, y growing away from the viewer. */
export function toModel(frame: PeakFrame, [lon, lat]: LonLat): [x: number, y: number] {
  const [a, b] = FACING[frame.front];
  const [perLon, perLat] = metresPerDegree(frame.lat);
  const east = (lon - frame.lon) * perLon;
  const north = (lat - frame.lat) * perLat;
  const scale = metresPerMm(frame);
  return [SIDE / 2 + (east * b - north * a) / scale, SIDE / 2 + (east * a + north * b) / scale];
}

function toMap(frame: PeakFrame, x: number, y: number): LonLat {
  const [a, b] = FACING[frame.front];
  const [perLon, perLat] = metresPerDegree(frame.lat);
  const right = x - SIDE / 2;
  const away = y - SIDE / 2;
  const scale = metresPerMm(frame);
  return [
    frame.lon + ((right * b + away * a) * scale) / perLon,
    frame.lat + ((-right * a + away * b) * scale) / perLat,
  ];
}

/** The height maps store metres in the colour channels: R × 256 + G + B / 256 − 32768. */
async function loadHeights(url: string, size: number): Promise<Float32Array> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Height map ${url}: HTTP ${response.status}`);
  const bitmap = await createImageBitmap(await response.blob(), {
    colorSpaceConversion: "none",
    premultiplyAlpha: "none",
  });
  if (bitmap.width !== size || bitmap.height !== size) throw new Error(`Height map ${url}: wrong size`);
  const canvas = new OffscreenCanvas(size, size);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("2D canvas is not available");
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  const { data } = context.getImageData(0, 0, size, size);
  const metres = new Float32Array(size * size);
  for (let i = 0; i < metres.length; i++) {
    metres[i] = 256 * data[4 * i] + data[4 * i + 1] + data[4 * i + 2] / 256 - 32768;
  }
  return metres;
}

type Sampler = (point: LonLat) => number;

/** Downloads the tiles around a place and reads heights between their points. */
async function loadTiles(lat: number, lon: number, km: number): Promise<Sampler> {
  const equator = 40075 * Math.cos((lat * Math.PI) / 180);
  let zoom = MAX_ZOOM;
  while (zoom > 5 && km / (equator / 2 ** zoom) > TILE_SPREAD) zoom--;
  const world = 2 ** zoom;
  const column = (value: number) => ((value + 180) / 360) * world;
  const row = (value: number) => ((1 - Math.asinh(Math.tan((value * Math.PI) / 180)) / Math.PI) / 2) * world;

  const [perLon, perLat] = metresPerDegree(lat);
  const reach = 500 * km * 1.03;
  const [left, right] = [lon - reach / perLon, lon + reach / perLon].map((value) => Math.floor(column(value)));
  const [top, bottom] = [lat + reach / perLat, lat - reach / perLat].map((value) => Math.floor(row(value)));
  const width = (right - left + 1) * TILE;
  const height = (bottom - top + 1) * TILE;
  const metres = new Float32Array(width * height);

  const loadTile = async (x: number, y: number) => {
    const tile = await loadHeights(`${TILES}/${zoom}/${x}/${y}.png`, TILE);
    for (let line = 0; line < TILE; line++) {
      const start = ((y - top) * TILE + line) * width + (x - left) * TILE;
      metres.set(tile.subarray(line * TILE, (line + 1) * TILE), start);
    }
  };
  const tiles: Promise<void>[] = [];
  for (let x = left; x <= right; x++) for (let y = top; y <= bottom; y++) tiles.push(loadTile(x, y));
  await Promise.all(tiles);

  return ([pointLon, pointLat]) => {
    const x = clamp((column(pointLon) - left) * TILE - 0.5, 0, width - 1.001);
    const y = clamp((row(pointLat) - top) * TILE - 0.5, 0, height - 1.001);
    const at = Math.floor(y) * width + Math.floor(x);
    const [dx, dy] = [x % 1, y % 1];
    const upper = metres[at] * (1 - dx) + metres[at + 1] * dx;
    const lower = metres[at + width] * (1 - dx) + metres[at + width + 1] * dx;
    return upper * (1 - dy) + lower * dy;
  };
}

/** Faces the model so that its lowest side is in front. */
function lowestFront(sample: Sampler, square: Omit<PeakFrame, "front">): PeakFrame["front"] {
  const slopeTo = (front: PeakFrame["front"]) => {
    let slope = 0;
    for (let i = 0; i < 24; i++) {
      for (let j = 0; j < 8; j++) {
        const x = (SIDE * i) / 23;
        const y = (SIDE * j) / 23;
        slope += sample(toMap({ ...square, front }, x, y)) - sample(toMap({ ...square, front }, x, SIDE - y));
      }
    }
    return slope;
  };
  return FRONTS.map((front) => ({ front, slope: slopeTo(front) })).reduce((best, item) =>
    item.slope < best.slope ? item : best,
  ).front;
}

/** Reads the model's grid from the map and smooths out single-point noise. */
function readGrid(sample: Sampler, frame: PeakFrame) {
  const metres = new Float32Array(GRID * GRID);
  const across = new Float32Array(metres.length);
  const inside = (value: number) => clamp(value, 0, GRID - 1);
  for (let row = 0; row < GRID; row++) {
    for (let column = 0; column < GRID; column++) {
      metres[row * GRID + column] = sample(toMap(frame, column * CELL, SIDE - row * CELL));
    }
  }
  for (let row = 0; row < GRID; row++) {
    for (let column = 0; column < GRID; column++) {
      const at = (c: number) => metres[row * GRID + inside(c)];
      across[row * GRID + column] = (at(column - 1) + 2 * at(column) + at(column + 1)) / 4;
    }
  }
  for (let row = 0; row < GRID; row++) {
    for (let column = 0; column < GRID; column++) {
      const at = (r: number) => across[inside(r) * GRID + column];
      metres[row * GRID + column] = (at(row - 1) + 2 * at(row) + at(row + 1)) / 4;
    }
  }
  return metres;
}

/** The open map has steps and holes in places: such a relief is better built by hand. */
function isRough(metres: Float32Array, km: number) {
  const limit = ((1000 * km) / (GRID - 1)) * 6;
  let bad = 0;
  for (let row = 3; row < GRID - 3; row++) {
    for (let column = 3; column < GRID - 3; column++) {
      const at = row * GRID + column;
      const twice = 2 * metres[at];
      const bendX = Math.abs(metres[at - 3] + metres[at + 3] - twice);
      const bendY = Math.abs(metres[at - 3 * GRID] + metres[at + 3 * GRID] - twice);
      if (bendX > limit || bendY > limit) bad++;
    }
  }
  return bad / metres.length > MAX_ROUGH_SHARE;
}

function squareAround(points: LonLat[]): Omit<PeakFrame, "front"> {
  const range = (axis: 0 | 1) => {
    const [min, max] = points.reduce(
      ([low, high], point) => [Math.min(low, point[axis]), Math.max(high, point[axis])],
      [Infinity, -Infinity],
    );
    return { middle: (min + max) / 2, size: max - min };
  };
  const [lon, lat] = [range(0), range(1)];
  const [perLon, perLat] = metresPerDegree(lat.middle);
  const longest = Math.max(lon.size * perLon, lat.size * perLat) / 1000;
  return { lat: lat.middle, lon: lon.middle, km: Math.max(MIN_KM, Math.ceil(longest * 12) / 10) };
}

const lowestOf = (values: Float32Array) => values.reduce((min, value) => Math.min(min, value), Infinity);
export const highestOf = (values: Float32Array) =>
  values.reduce((max, value) => Math.max(max, value), -Infinity);

async function cutFromMap(pick: Exclude<Pick, { kind: "place" }>): Promise<Terrain> {
  const isTrack = pick.kind === "track";
  const square = isTrack
    ? squareAround(pick.track.points)
    : { lat: pick.lat, lon: pick.lon, km: pick.ele > HIGH_PEAK_M ? 6 : 5 };
  if (square.km > MAX_KM) throw new TerrainError("big");

  // A peak is set back from the centre later, so it needs a wider piece of the map.
  const sample = await loadTiles(square.lat, square.lon, isTrack ? square.km : 1.3 * square.km);
  let frame: PeakFrame = { ...square, front: lowestFront(sample, square) };
  if (!isTrack) {
    const [lon, lat] = toMap(frame, SIDE / 2, SIDE / 2 - 0.12 * SIDE);
    frame = { ...frame, lon, lat };
  }
  const metres = readGrid(sample, frame);
  if (isRough(metres, square.km)) throw new TerrainError("rough");
  const isFlat = highestOf(metres) - lowestOf(metres) < FLAT_M;
  if (!isTrack) return { frame, metres, route: null, facts: null, isFlat };

  const { points, heights: recorded, km } = pick.track;
  const onMap = points.map((point) => {
    const [x, y] = toModel(frame, point);
    const row = clamp(Math.round((SIDE - y) / CELL), 0, GRID - 1);
    return metres[row * GRID + clamp(Math.round(x / CELL), 0, GRID - 1)];
  });
  const hasRecorded = recorded.filter((height) => height !== null).length > 0.9 * recorded.length;
  const heights = hasRecorded ? recorded.map((height, i) => height ?? onMap[i]) : onMap;
  const facts = {
    top: Math.round(heights[highestIndex(heights)]),
    km: km || lengthKm(points),
    climb: climbOf(heights),
  };
  return { frame, metres, route: points, facts, isFlat };
}

export async function loadTerrain(pick: Pick): Promise<Terrain> {
  if (pick.kind !== "place") return cutFromMap(pick);
  const { id, frame, route = null } = pick.place;
  const metres = await loadHeights(`/sites/tabyldy/gora/${id}.webp`, GRID);
  return { frame, metres, route, facts: null, isFlat: highestOf(metres) - lowestOf(metres) < FLAT_M };
}
