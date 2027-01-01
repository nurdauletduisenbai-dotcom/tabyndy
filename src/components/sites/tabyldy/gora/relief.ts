import type { LonLat, PeakFrame } from "../data/peaks";
import { type Pick, pickKey, type RouteFacts } from "./pick";
import { CELL, clamp, GRID, highestOf, loadTerrain, metresPerMm, SIDE, type Terrain, toModel } from "./terrain";

/** The large model, 18.5 cm wide, is this many times the small one. */
export const BIG_SCALE = 185 / 120;

/** Half-width and height of the raised route. On the large model it is only slightly wider. */
const SMALL_PATH = { halfWidth: 1, lift: 0.9 };
const BIG_PATH = { halfWidth: 1.25 / BIG_SCALE, lift: 1.1 / BIG_SCALE };

export interface Relief {
  /** Height above the lowest point, at the map's own horizontal scale. */
  heights: Float32Array;
  /** The same before the ground was levelled for the route. */
  natural: Float32Array;
  /** Extra height of the raised route. */
  raised: Float32Array;
  /** How much open sky each point sees: 0 in a deep gorge, 1 on a ridge. */
  sky: Float32Array;
  /** The route as x, y pairs, with y growing away from the viewer. */
  path: Float32Array | null;
  pathHalfWidth: number;
  facts: RouteFacts | null;
  /** Too level for a mountain. */
  isFlat: boolean;
}

const SMOOTHING = [0.133, 0.126, 0.106, 0.081, 0.055, 0.033, 0.018, 0.009];

/** Resamples the route every quarter millimetre and rounds off its corners. */
function smoothRoute(frame: PeakFrame, route: LonLat[]): Float32Array {
  const corners = route.map((point) => toModel(frame, point));
  const points: [number, number][] = [];
  let along = 0;
  for (let i = 1; i < corners.length; i++) {
    const [x0, y0] = corners[i - 1];
    const [x1, y1] = corners[i];
    const length = Math.hypot(x1 - x0, y1 - y0);
    for (; along < length; along += 0.25) {
      points.push([x0 + ((x1 - x0) * along) / length, y0 + ((y1 - y0) * along) / length]);
    }
    along -= length;
  }
  points.push(corners[corners.length - 1]);

  const last = points.length - 1;
  const path = new Float32Array(points.length * 2);
  points.forEach((point, i) => {
    for (const axis of [0, 1] as const) {
      let sum = 0;
      let total = 0;
      for (let k = 1 - SMOOTHING.length; k < SMOOTHING.length; k++) {
        const weight = SMOOTHING[Math.abs(k)];
        sum += weight * points[clamp(i + k, 0, last)][axis];
        total += weight;
      }
      path[2 * i + axis] = i === 0 || i === last ? point[axis] : sum / total;
    }
  });
  return path;
}

/** Levels the ground across the route and raises it slightly, the way it is printed. */
function raiseRoute(heights: Float32Array, path: Float32Array, { halfWidth, lift }: typeof SMALL_PATH) {
  const ground = heights.slice();
  const raised = new Float32Array(heights.length);
  const nearest = new Float32Array(heights.length).fill(Infinity);
  const count = path.length / 2;
  const reach = Math.ceil(halfWidth / CELL) + 1;

  const under = Array.from({ length: count }, (_, i) => {
    const column = clamp(Math.round(path[2 * i] / CELL), 0, GRID - 1);
    const row = clamp(Math.round((SIDE - path[2 * i + 1]) / CELL), 0, GRID - 1);
    return ground[row * GRID + column];
  });

  for (let i = 0; i < count; i++) {
    const window = under.slice(Math.max(0, i - 6), i + 7);
    const level = window.reduce((sum, height) => sum + height, 0) / window.length;
    const x = path[2 * i];
    const y = SIDE - path[2 * i + 1];
    const column = Math.round(x / CELL);
    const row = Math.round(y / CELL);
    for (let r = Math.max(row - reach, 0); r <= Math.min(row + reach, GRID - 1); r++) {
      for (let c = Math.max(column - reach, 0); c <= Math.min(column + reach, GRID - 1); c++) {
        const at = r * GRID + c;
        const distance = Math.hypot(c * CELL - x, r * CELL - y);
        if (distance >= nearest[at] || distance >= 1.15 * halfWidth) continue;
        nearest[at] = distance;
        heights[at] = Math.max(level, ground[at] - 0.4);
        raised[at] = lift * Math.max(1 - (distance / halfWidth) ** 2, 0) ** 0.55;
      }
    }
  }
  return raised;
}

const SKY_DIRECTIONS = 12;
const SKY_STEPS = [1, 2, 4, 7, 12, 19, 28];

/** Ambient shading: looks for the horizon in 12 directions, on a grid half as fine. */
function skyVisibility(heights: Float32Array): Float32Array {
  const size = (GRID + 1) / 2;
  const cell = 2 * CELL;
  const scale = 45 / Math.max(highestOf(heights), 1);
  const ground = new Float32Array(size * size);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) ground[r * size + c] = heights[2 * r * GRID + 2 * c] * scale;
  }

  const open = new Float32Array(size * size);
  for (let d = 0; d < SKY_DIRECTIONS; d++) {
    const angle = (2 * Math.PI * d) / SKY_DIRECTIONS;
    const steps = SKY_STEPS.map((step) => ({
      dr: Math.round(step * Math.cos(angle)),
      dc: Math.round(step * Math.sin(angle)),
      distance: step * cell,
    }));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        let slope = 0;
        for (const { dr, dc, distance } of steps) {
          const row = r + dr;
          const column = c + dc;
          if (row < 0 || column < 0 || row >= size || column >= size) break;
          slope = Math.max(slope, (ground[row * size + column] - ground[r * size + c]) / distance);
        }
        open[r * size + c] += (1 - slope / Math.sqrt(1 + slope * slope)) / SKY_DIRECTIONS;
      }
    }
  }

  const sky = new Float32Array(GRID * GRID);
  for (let r = 0; r < GRID; r++) {
    for (let c = 0; c < GRID; c++) {
      const r0 = r >> 1;
      const c0 = c >> 1;
      const r1 = Math.min(r0 + 1, size - 1);
      const c1 = Math.min(c0 + 1, size - 1);
      const down = (r & 1) / 2;
      const right = (c & 1) / 2;
      const above = open[r0 * size + c0] * (1 - right) + open[r0 * size + c1] * right;
      const below = open[r1 * size + c0] * (1 - right) + open[r1 * size + c1] * right;
      sky[r * GRID + c] = above * (1 - down) + below * down;
    }
  }
  return sky;
}

function shape({ frame, metres, route, facts, isFlat }: Terrain, options: ReliefOptions): Relief {
  const pathSize = options.big ? BIG_PATH : SMALL_PATH;
  const lowest = metres.reduce((min, value) => Math.min(min, value), Infinity);
  const heights = metres.map((value) => (value - lowest) / metresPerMm(frame));
  const path = route && options.route ? smoothRoute(frame, route) : null;
  const natural = heights.slice();
  const raised = path ? raiseRoute(heights, path, pathSize) : new Float32Array(heights.length);
  return {
    heights,
    natural,
    raised,
    sky: skyVisibility(heights),
    path,
    pathHalfWidth: pathSize.halfWidth,
    facts,
    isFlat,
  };
}

const MAX_KEPT = 8;

/** Remembers the last few results; a failed one is tried again next time. */
function remember<T>(cache: Map<string, Promise<T>>, key: string, load: () => Promise<T>) {
  const known = cache.get(key);
  if (known) return known;
  const result = load();
  cache.set(key, result);
  result.catch(() => cache.delete(key));
  const [oldest] = cache.keys();
  if (cache.size > MAX_KEPT && oldest) cache.delete(oldest);
  return result;
}

const terrains = new Map<string, Promise<Terrain>>();
const reliefs = new Map<string, Promise<Relief>>();

export interface ReliefOptions {
  /** Show the route, if there is one. */
  route: boolean;
  /** Made for the large model. */
  big: boolean;
}

export function loadRelief(pick: Pick, options: ReliefOptions): Promise<Relief> {
  const key = pickKey(pick);
  return remember(reliefs, `${key}|${options.route}|${options.big}`, async () =>
    shape(await remember(terrains, key, () => loadTerrain(pick)), options),
  );
}

export interface Fit {
  /** Height of the plain block under the mountain. */
  base: number;
  /** Letter height of the two engraved lines. */
  sizes: [number, number];
  /** Vertical scale of the lower and the taller mountain. */
  stretch: { normal: number; tall: number };
  /** Where the engraving starts, measured up from the bottom of the block. */
  textTop: { normal: number; tall: number };
}

const TOTAL_HEIGHT = { normal: 50, tall: 70 };
const floorTo = (value: number, step: number) => Math.floor(value / step + 1e-9) * step;

/**
 * Picks the block height so both engraved lines fit on the front wall.
 * `widths` are the lengths of the lines when set 1 mm high, `maxSize` the largest letters of the first one.
 */
export function fitToBlock(heights: Float32Array, widths: [number, number], maxSize = 6.7): Fit {
  const largest = widths[0] ? Math.min(maxSize, floorTo(105 / widths[0], 0.1)) : maxSize;
  const second = largest < maxSize ? Math.round(8.5 * largest) / 10 : 5;
  const smaller = widths[1] ? Math.min(5, second, floorTo(105 / widths[1], 0.1)) : 0;
  const peak = Math.max(highestOf(heights), 0.5);
  const frontRow = GRID * (GRID - 1);

  let fit: Fit = {
    base: 24,
    sizes: [largest, smaller],
    stretch: { normal: 1, tall: 1 },
    textTop: { normal: 18, tall: 18 },
  };
  for (const shrink of [1, 0.9, 0.8, 0.7]) {
    const sizes: [number, number] = [floorTo(largest * shrink, 0.1), floorTo(smaller * shrink, 0.1)];
    const textHeight = 0.72 * sizes[0] + (sizes[1] ? 0.72 * sizes[1] + 3 : 0);
    const half = Math.max(widths[0] * sizes[0], widths[1] * sizes[1]) / 2;
    const from = Math.max(0, Math.floor((SIDE / 2 - half) / CELL));
    const to = Math.min(GRID - 1, Math.ceil((SIDE / 2 + half) / CELL));
    const lowestInFront = heights
      .subarray(frontRow + from, frontRow + to + 1)
      .reduce((min, value) => Math.min(min, value), Infinity);

    for (let base = 8; base <= 24; base += 0.5) {
      const stretchFor = (total: number, limit: number) => Math.min((total - base) / peak, limit);
      const textTopFor = (stretch: number) => Math.min(18, floorTo(base + lowestInFront * stretch - 1.6, 0.5));
      const stretch = {
        normal: stretchFor(TOTAL_HEIGHT.normal, 4),
        tall: stretchFor(TOTAL_HEIGHT.tall, 5.6),
      };
      const textTop = { normal: textTopFor(stretch.normal), tall: textTopFor(stretch.tall) };
      fit = { base, sizes, stretch, textTop };
      // The block is shared by both heights, so the text must fit both.
      if (Math.min(textTop.normal, textTop.tall) - textHeight >= 2.5) return fit;
    }
  }
  return fit;
}
