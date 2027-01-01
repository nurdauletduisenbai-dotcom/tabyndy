import type { Relief } from "../../gora/relief";
import { CELL, clamp, GRID, SIDE } from "../../gora/terrain";

/** Points of the mountain the camera works with, in model millimetres from its centre. */
export interface Landmarks {
  /** Start of the climb: the first point of the route, or a level place at the foot. */
  foot: { x: number; z: number; height: number };
  summit: { x: number; z: number; height: number };
  /** Between the two: the camera looks here. */
  middle: { x: number; z: number };
  /** The direction the mountain looks best from, in radians. */
  face: number;
}

const HALF = SIDE / 2;
const smoothstep = (value: number, from: number, to: number) => {
  const share = clamp((value - from) / (to - from), 0, 1);
  return share * share * (3 - 2 * share);
};

/** Height at any point; past the edge the map is mirrored. */
function heightAt(heights: Float32Array, x: number, z: number) {
  const inside = (value: number) => {
    const cell = Math.abs((value + HALF) / CELL);
    return clamp(GRID - 1 - Math.abs(GRID - 1 - cell), 0, GRID - 1.001);
  };
  const column = inside(x);
  const row = inside(z);
  const c = Math.floor(column);
  const r = Math.floor(row);
  const right = column - c;
  const down = row - r;
  const at = r * GRID + c;
  return (
    (heights[at] * (1 - right) + heights[at + 1] * right) * (1 - down) +
    (heights[at + GRID] * (1 - right) + heights[at + GRID + 1] * right) * down
  );
}

/** The mountain with its surroundings: outside the map the ground sinks under the clouds. */
function groundAt(heights: Float32Array, x: number, z: number, footHeight: number) {
  const outside = Math.hypot(Math.max(Math.abs(x) - HALF, 0), Math.max(Math.abs(z) - HALF, 0));
  const sunk = smoothstep(outside, 0, 44);
  return sunk === 1 ? footHeight - 6 : heightAt(heights, x, z) * (1 - sunk) + (footHeight - 6) * sunk;
}

const pointAt = (heights: Float32Array, at: number) => ({
  x: (at % GRID) * CELL - HALF,
  z: Math.floor(at / GRID) * CELL - HALF,
  height: heights[at],
});

const highestPoint = (heights: Float32Array) =>
  pointAt(heights, heights.reduce((best, height, at) => (height > heights[best] ? at : best), 0));

/** The most level low place in the front half of the map. */
function levelFoot(heights: Float32Array) {
  const margin = 36;
  let best = 0;
  let lowest = Infinity;
  for (let r = (GRID - 1) / 2; r < GRID - margin; r += 3) {
    for (let c = margin; c < GRID - margin; c += 3) {
      const at = r * GRID + c;
      const drops = [-12, 12, -12 * GRID, 12 * GRID].map((step) => Math.abs(heights[at + step] - heights[at]));
      const score = heights[at] + 0.6 * Math.max(...drops);
      if (score < lowest) [lowest, best] = [score, at];
    }
  }
  return pointAt(heights, best);
}

const CAMERA_DISTANCE = 330;
const CAMERA_HEIGHT = 58;

/** Tries the directions around the mountain: the summit and the climb should be seen, not hidden. */
function bestFace(
  { natural: heights, path }: Relief,
  { foot, summit, middle }: Omit<Landmarks, "face">,
  stretch: number,
) {
  const climb = summit.height - foot.height;
  const watched = Array.from({ length: 7 }, (_, i) => ({
    point: [foot.x, foot.height + 0.6 + (climb * i) / 6, foot.z],
    weight: 1.1,
  }));
  watched.push({ point: [summit.x, summit.height + 0.8, summit.z], weight: 4 });
  if (path) {
    for (let i = 0; i < 24; i++) {
      const at = Math.floor((i / 23) * (path.length / 2 - 1));
      const x = path[2 * at] - HALF;
      const z = HALF - path[2 * at + 1];
      watched.push({ point: [x, heightAt(heights, x, z) + 0.8, z], weight: 0.3 });
    }
  }

  const cameraY = foot.height + CAMERA_HEIGHT / stretch;
  let face = 0;
  let best = -Infinity;
  for (let angle = -Math.PI; angle < Math.PI; angle += Math.PI / 40) {
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    const cameraX = middle.x - CAMERA_DISTANCE * sin;
    const cameraZ = middle.z + CAMERA_DISTANCE * cos;
    const isSeen = ([x, y, z]: number[]) => {
      for (let along = 0.012; along < 0.42; along += along < 0.08 ? 0.006 : 0.012) {
        const ground = groundAt(
          heights,
          x + (cameraX - x) * along,
          z + (cameraZ - z) * along,
          foot.height,
        );
        if (ground > y + (cameraY - y) * along) return false;
      }
      return true;
    };
    let score = 0.6 * cos;
    for (const { point, weight } of watched) if (isSeen(point)) score += weight;

    const centre = middle.x * cos + middle.z * sin;
    const across = ({ x, z }: { x: number; z: number }) =>
      ((x * cos + z * sin - centre) * CAMERA_DISTANCE) /
      (CAMERA_DISTANCE + x * sin - z * cos - middle.x * sin + middle.z * cos);
    const footAcross = across(foot);
    const summitAcross = across(summit);
    score -= 0.9 * Math.max(Math.abs(footAcross) - 36, 0) + 0.4 * Math.max(Math.abs(summitAcross) - 34, 0);
    score -= 0.16 * Math.max(22 - Math.abs(footAcross - summitAcross), 0);
    if (score > best) [best, face] = [score, angle];
  }
  return face;
}

export function findLandmarks(relief: Relief, stretch: number): Landmarks {
  const { natural: heights, path } = relief;
  let foot = levelFoot(heights);
  let summit = highestPoint(heights);
  if (path) {
    const place = (at: number) => {
      const x = path[at] - HALF;
      const z = HALF - path[at + 1];
      return { x, z, height: heightAt(heights, x, z) };
    };
    foot = place(0);
    summit = place(path.length - 2);
  }
  const middle = { x: 0.42 * foot.x + 0.58 * summit.x, z: 0.42 * foot.z + 0.58 * summit.z };
  const marks = { foot, summit, middle };
  return { ...marks, face: bestFace(relief, marks, stretch) };
}
