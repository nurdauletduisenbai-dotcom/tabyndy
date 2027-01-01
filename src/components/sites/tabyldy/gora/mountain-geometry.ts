import * as THREE from "three";
import type { Relief } from "./relief";
import { CELL, GRID, SIDE } from "./terrain";

const HALF = SIDE / 2;

const smoothstep = THREE.MathUtils.smoothstep;
const lerp = THREE.MathUtils.lerp;

function toGeometry(
  attributes: { position: number[] | Float32Array; normal: number[] | Float32Array; color: number[] | Float32Array; uv: number[] | Float32Array },
  index: number[] | Uint32Array,
) {
  const geometry = new THREE.BufferGeometry();
  for (const [name, values] of Object.entries(attributes)) {
    const array = values instanceof Float32Array ? values : new Float32Array(values);
    geometry.setAttribute(name, new THREE.BufferAttribute(array, name === "uv" ? 2 : 3));
  }
  geometry.setIndex(new THREE.BufferAttribute(index instanceof Uint32Array ? index : new Uint32Array(index), 1));
  return geometry;
}

/** The mountain itself, without the block under it; gorges are darkened through vertex colours. */
export function surfaceGeometry({ heights, raised, sky }: Relief, stretch: number) {
  const surface = heights.map((height, i) => height * stretch + raised[i]);
  const count = GRID * GRID;
  const position = new Float32Array(3 * count);
  const normal = new Float32Array(3 * count);
  const color = new Float32Array(3 * count);
  const uv = new Float32Array(2 * count);
  const index = new Uint32Array(6 * (GRID - 1) ** 2);
  const height = (row: number, column: number) =>
    surface[THREE.MathUtils.clamp(row, 0, GRID - 1) * GRID + THREE.MathUtils.clamp(column, 0, GRID - 1)];

  const slope = new THREE.Vector3();
  let next = 0;
  for (let row = 0; row < GRID; row++) {
    for (let column = 0; column < GRID; column++) {
      const i = row * GRID + column;
      position.set([column * CELL - HALF, surface[i], row * CELL - HALF], 3 * i);
      slope
        .set(
          (height(row, column - 1) - height(row, column + 1)) / (2 * CELL),
          1,
          (height(row - 1, column) - height(row + 1, column)) / (2 * CELL),
        )
        .normalize()
        .toArray(normal, 3 * i);
      color.fill(lerp(0.42, 1.06, smoothstep(sky[i], 0.25, 0.95)), 3 * i, 3 * i + 3);
      uv.set([column / (GRID - 1), 1 - row / (GRID - 1)], 2 * i);

      if (!row || !column) continue;
      const [a, b, c] = [i - GRID - 1, i - GRID, i - 1];
      // Split each square along its flatter diagonal, so ridges stay sharp.
      const alongMain = Math.abs(surface[a] - surface[i]) < Math.abs(surface[b] - surface[c]);
      index.set(alongMain ? [a, c, i, a, i, b] : [a, c, b, b, c, i], next);
      next += 6;
    }
  }
  return toGeometry({ position, normal, color, uv }, index);
}

const WALL_ROWS = [0, 3.5, 7];
const WALL_TINT = [1.1, 1.15, 1.22];

interface Wall {
  /** Height of the block under the mountain. */
  base: number;
  stretch: number;
  /** Where the engraved picture starts and how tall it is. */
  textTop: number;
  textHeight: number;
}

/** Four plain walls under the mountain's edge. The front one carries the engraving. */
export function wallGeometry(
  { heights, raised }: Relief,
  { base, stretch, textTop, textHeight }: Wall,
) {
  const position: number[] = [];
  const normal: number[] = [];
  const color: number[] = [];
  const uv: number[] = [];
  const speckUv: number[] = [];
  const index: number[] = [];
  const end = GRID - 1;
  const walls: { at: (i: number) => [row: number, column: number]; facing: [number, number, number] }[] = [
    { at: (i) => [end, i], facing: [0, 0, 1] },
    { at: (i) => [end - i, end], facing: [1, 0, 0] },
    { at: (i) => [0, end - i], facing: [0, 0, -1] },
    { at: (i) => [i, 0], facing: [-1, 0, 0] },
  ];
  const rows = WALL_ROWS.length + 1;

  walls.forEach(({ at, facing }, wall) => {
    for (let i = 0; i < GRID; i++) {
      const [row, column] = at(i);
      const edge = row * GRID + column;
      [...WALL_ROWS, base + heights[edge] * stretch + raised[edge]].forEach((y, level) => {
        position.push(column * CELL - HALF, y, row * CELL - HALF);
        normal.push(...facing);
        const shade = 0.72 + 0.28 * smoothstep(y, 0, 7);
        color.push(...WALL_TINT.map((tint) => tint * shade));
        if (wall === 0) uv.push(column / end, 1 - (textTop - y) / textHeight);
        else uv.push(0, 0);
        speckUv.push(wall * 0.37 + i / end, y / SIDE);
        if (!i || !level) return;
        const v = position.length / 3 - 1;
        index.push(v - rows - 1, v - 1, v, v - rows - 1, v, v - rows);
      });
    }
  });
  const geometry = toGeometry({ position, normal, color, uv }, index);
  geometry.setAttribute("uv1", new THREE.Float32BufferAttribute(speckUv, 2));
  return geometry;
}

const BEVEL = 2.5;

/** The granite slab the mountain stands on, 20 mm thick with bevelled edges. */
export function slabGeometry(side: number) {
  const half = side / 2 - BEVEL;
  const outline = new THREE.Shape([
    new THREE.Vector2(-half, -half),
    new THREE.Vector2(half, -half),
    new THREE.Vector2(half, half),
    new THREE.Vector2(-half, half),
  ]);
  return new THREE.ExtrudeGeometry(outline, {
    depth: 20 - 2 * BEVEL,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelSegments: 1,
  })
    .rotateX(-Math.PI / 2)
    .translate(0, BEVEL, 0);
}
