import { PerspectiveCamera, Vector3 } from "three";
import type { ThingId } from "./ideas";

export type Item = ThingId | "mix";

export const FIELD_OF_VIEW = 24;
/** Batches up to this size show every kind of thing once when they are mixed. */
export const MIX_SIZE = 12;

/** Footprint of one piece with the space around it, and how the camera looks at a batch. */
export interface View {
  stepX: number;
  stepZ: number;
  /** Camera height, in degrees. */
  pitch: number;
  /** How many pieces fit in the picture; the rest run on into the distance. */
  fit: number;
  yaw: number;
}

const views: Partial<Record<Item, View>> = {
  mix: { stepX: 134, stepZ: 128, pitch: 21, fit: 36, yaw: -0.14 },
  tag: { stepX: 98, stepZ: 42, pitch: 50, fit: 100, yaw: -0.13 },
  award: { stepX: 150, stepZ: 130, pitch: 17, fit: 60, yaw: -0.42 },
  sign: { stepX: 250, stepZ: 170, pitch: 18, fit: 40, yaw: -0.34 },
  box: { stepX: 180, stepZ: 175, pitch: 32, fit: 60, yaw: -0.5 },
  part: { stepX: 150, stepZ: 110, pitch: 36, fit: 80, yaw: -0.4 },
};

export const viewOf = (item: Item, size: Vector3): View =>
  views[item] ?? { stepX: size.x + 34, stepZ: size.z + 46, pitch: 19, fit: 48, yaw: -0.36 };

/** Things of a mixed batch and how much each is scaled to look right next to the others. */
export const mix: [id: ThingId, scale: number][] = [
  ["truck", 1.02], ["duck", 0.95], ["stapler", 0.98], ["person", 1.02], ["box", 0.72], ["pens", 0.86],
  ["building", 1.12], ["dino", 1.06], ["cup", 1.06], ["award", 0.72], ["cactus", 1], ["part", 0.92],
];

export interface Spot {
  x: number;
  z: number;
  kind: ThingId;
  scale: number;
  turn: number;
}

/** How wide a batch is for the shape of the stage. */
function spread(item: Item, aspect: number) {
  const isNarrow = aspect < 1.4;
  if (item === "tag") return isNarrow ? 0.75 : 1.7;
  if (item === "mix") return isNarrow ? 1.7 : 2.6;
  return 1.25;
}

const untidiness: Partial<Record<Item, number>> = { tag: 0.1, mix: 0.4 };

/** Always the same for the same number, so pieces do not jump between redraws. */
function noise(seed: number) {
  const value = 43758.5453 * Math.sin(12.9898 * seed);
  return value - Math.floor(value);
}

/** Places a batch in rows that fill the stage. */
export function arrange(item: Item, quantity: number, aspect: number, { stepX, stepZ, pitch }: View) {
  const foreshortened = stepX / Math.max(Math.sin((pitch * Math.PI) / 180), 0.42);
  const ideal = Math.sqrt((quantity * aspect * stepZ * spread(item, aspect)) / foreshortened + 0.2);
  let columns = Math.max(1, Math.min(quantity, Math.round(ideal)));
  // Full rows look better, if there is a divisor close enough.
  let worst = 1.55;
  for (let divisor = 1; divisor <= quantity; divisor++) {
    const mismatch = Math.max(divisor / ideal, ideal / divisor);
    if (quantity % divisor === 0 && mismatch < worst) [worst, columns] = [mismatch, divisor];
  }
  const rows = Math.ceil(quantity / columns);

  const spots = Array.from({ length: quantity }, (_, index): Spot => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const inRow = row === rows - 1 ? quantity - row * columns : columns;
    const [kind, scale] =
      item === "mix"
        ? mix[quantity <= MIX_SIZE ? index : (5 * column + 7 * row) % mix.length]
        : ([item, 1] as const);
    return {
      x: (column - (inRow - 1) / 2) * stepX,
      z: ((rows - 1) / 2 - row) * stepZ,
      kind,
      scale,
      turn: (noise(index) - 0.5) * (untidiness[item] ?? 0.05),
    };
  });
  return { spots, width: columns * stepX, depth: rows * stepZ };
}

/** Puts the camera in front of a point on the ground, `height` above it. */
export function aimCamera(
  camera: PerspectiveCamera,
  { distance, height, z, pitch }: { distance: number; height: number; z: number; pitch: number },
) {
  const angle = (pitch * Math.PI) / 180;
  camera.position.set(0, height + Math.sin(angle) * distance, z + Math.cos(angle) * distance);
  camera.lookAt(0, height, z);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
}

/** The closest distance from which a block of this size is seen whole. */
export function fitDistance(size: Vector3, aspect: number, { pitch, yaw }: View) {
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, aspect, 1, 1e6);
  const corner = new Vector3();
  const isWhole = (distance: number) => {
    aimCamera(camera, { distance, height: 0.45 * size.y, z: 0, pitch });
    for (const sideX of [-1, 1]) {
      for (const sideZ of [-1, 1]) {
        for (const y of [0, size.y]) {
          const x = (sideX * size.x) / 2;
          const z = (sideZ * size.z) / 2;
          corner.set(
            x * Math.cos(yaw) + z * Math.sin(yaw),
            y,
            z * Math.cos(yaw) - x * Math.sin(yaw),
          );
          corner.project(camera);
          if (Math.abs(corner.x) > 0.93 || Math.abs(corner.y) > 0.9) return false;
        }
      }
    }
    return true;
  };
  let [near, far] = [50, 6e4];
  for (let step = 0; step < 26; step++) {
    const middle = (near + far) / 2;
    if (isWhole(middle)) far = middle;
    else near = middle;
  }
  return far;
}
