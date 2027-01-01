import * as THREE from "three";
import type { PuzzlePlace } from "./places";

const FOLDER = "/sites/tabyldy/puzzles";

/** Heights from 0 to 1, row by row from the back. */
export interface ReliefMap {
  lift: Float32Array;
  columns: number;
  rows: number;
  /** Buildings keep their sharp edges. */
  isCity: boolean;
  picture: ImageBitmap;
}

/** Outlines of all pieces. The puzzle is 1 wide and 1 / aspect deep. */
export interface Cut {
  aspect: number;
  outlines: Float32Array[];
}

async function fetchOk(file: string) {
  const response = await fetch(`${FOLDER}/${file}`);
  if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
  return response;
}

function remember<T>(load: (key: string) => Promise<T>) {
  const known = new Map<string, Promise<T>>();
  return (key: string) => {
    const loading = known.get(key) ?? load(key);
    known.set(key, loading);
    loading.catch(() => known.delete(key));
    return loading;
  };
}

/** The height maps keep the upper 8 bits in red and the lower 4 in green. */
async function loadLift(id: string) {
  const blob = await (await fetchOk(`${id}-h.webp`)).blob();
  const bitmap = await createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const { width: columns, height: rows } = bitmap;
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("2D canvas is not available");
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  const { data } = context.getImageData(0, 0, columns, rows);
  const lift = new Float32Array(columns * rows);
  for (let i = 0; i < lift.length; i++) lift[i] = (data[4 * i] * 16 + data[4 * i + 1] / 16) / 4095;
  return { lift, columns, rows };
}

const loadPicture = async (id: string) => createImageBitmap(await (await fetchOk(`${id}-c.webp`)).blob());

const liftOf = remember(loadLift);
const pictureOf = remember(loadPicture);

export async function loadReliefMap({ id, kind }: PuzzlePlace): Promise<ReliefMap> {
  const [heights, picture] = await Promise.all([liftOf(id), pictureOf(id)]);
  return { ...heights, picture, isCity: kind === "city" };
}

/** Outlines are stored as a first point and steps from it, in 1/8192 of the width. */
export const loadCut = remember(async (file: string): Promise<Cut> => {
  const { aspect, pieces } = (await (await fetchOk(`cut-${file}.json`)).json()) as {
    aspect: number;
    pieces: number[][];
  };
  const outlines = pieces.map((steps) => {
    const outline = new Float32Array(steps.length);
    let [x, z] = [0, 0];
    for (let i = 0; i < steps.length; i += 2) {
      x += steps[i];
      z += steps[i + 1];
      outline[i] = x / 8192;
      outline[i + 1] = z / 8192;
    }
    return outline;
  });
  return { aspect, outlines };
});

function samplerOf({ lift, columns, rows, isCity }: ReliefMap, aspect: number) {
  const at = (column: number, row: number) =>
    lift[Math.min(Math.max(row, 0), rows - 1) * columns + Math.min(Math.max(column, 0), columns - 1)];
  return (x: number, z: number) => {
    const u = x * columns - 0.5;
    const v = z * aspect * rows - 0.5;
    if (isCity) return at(Math.round(u), Math.round(v));
    const [column, row] = [Math.floor(u), Math.floor(v)];
    const [dx, dz] = [u - column, v - row];
    const back = at(column, row) * (1 - dx) + at(column + 1, row) * dx;
    const front = at(column, row + 1) * (1 - dx) + at(column + 1, row + 1) * dx;
    return back * (1 - dz) + front * dz;
  };
}

/** Keeps the part of a polygon on one side of the line where `axis` equals `limit`. */
function clip(polygon: number[], axis: 0 | 1, limit: number, side: 1 | -1) {
  const kept: number[] = [];
  const length = polygon.length;
  for (let i = 0; i < length; i += 2) {
    const next = (i + 2) % length;
    const from = (polygon[i + axis] - limit) * side;
    const to = (polygon[next + axis] - limit) * side;
    if (from >= 0) kept.push(polygon[i], polygon[i + 1]);
    if (from >= 0 === to >= 0) continue;
    const share = from / (from - to);
    const other = polygon[i + 1 - axis] + (polygon[next + 1 - axis] - polygon[i + 1 - axis]) * share;
    kept.push(...(axis === 0 ? [limit, other] : [other, limit]));
  }
  return kept;
}

class Builder {
  private positions: number[] = [];
  private normals: number[] = [];
  private uvs: number[] = [];
  private colors: number[] = [];
  private indices: number[] = [];

  vertex(x: number, y: number, z: number, normal: [number, number, number], u: number, v: number, shade: number) {
    this.positions.push(x, y, z);
    this.normals.push(...normal);
    this.uvs.push(u, v);
    this.colors.push(shade, shade, shade);
    return this.positions.length / 3 - 1;
  }

  face(a: number, b: number, c: number) {
    this.indices.push(a, b, c);
  }

  build() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setIndex(this.indices);
    return geometry;
  }
}

const EDGE_SHADE = 0.34;
const WALL_SHADE = 0.62;

export interface PieceGeometry {
  /** The relief and its sides, from 0 to 1 high. */
  top: THREE.BufferGeometry;
  /** The sides of the flat layer under it, from 0 to 1 high. */
  base: THREE.BufferGeometry;
  x: number;
  z: number;
}

/** Cuts the relief into solid pieces, `UNIT` wide in all and centred on the origin. */
export const UNIT = 100;

export function buildPieces(relief: ReliefMap, { aspect, outlines }: Cut, cells: number): PieceGeometry[] {
  const sample = samplerOf(relief, aspect);
  const cell = 1 / cells;
  const middle = { x: 0.5, z: 0.5 / aspect };
  const worldX = (x: number) => (x - middle.x) * UNIT;
  const worldZ = (z: number) => (z - middle.z) * UNIT;
  const slope = cell * UNIT * 2;

  return outlines.map((outline) => {
    const top = new Builder();
    const base = new Builder();
    let [left, right, back, front] = [Infinity, -Infinity, Infinity, -Infinity];
    let area = 0;
    for (let i = 0; i < outline.length; i += 2) {
      const next = (i + 2) % outline.length;
      left = Math.min(left, outline[i]);
      right = Math.max(right, outline[i]);
      back = Math.min(back, outline[i + 1]);
      front = Math.max(front, outline[i + 1]);
      area += outline[i] * outline[next + 1] - outline[next] * outline[i + 1];
    }

    const addTop = (x: number, z: number, isEdge: boolean) => {
      const dx = sample(x + cell, z) - sample(x - cell, z);
      const dz = sample(x, z + cell) - sample(x, z - cell);
      const length = Math.hypot(dx / slope, 1, dz / slope);
      const normal: [number, number, number] = [-dx / slope / length, 1 / length, -dz / slope / length];
      return top.vertex(worldX(x), sample(x, z), worldZ(z), normal, x, z * aspect, isEdge ? EDGE_SHADE : 1);
    };

    // The surface: whole cells inside the outline, trimmed ones along it.
    const firstColumn = Math.floor(left / cell);
    const firstRow = Math.floor(back / cell);
    const columns = Math.ceil(right / cell) - firstColumn;
    const rows = Math.ceil(front / cell) - firstRow;
    const crossed = new Uint8Array(columns * rows);
    for (let i = 0; i < outline.length; i += 2) {
      const next = (i + 2) % outline.length;
      const columnsOf = [outline[i], outline[next]].map((x) => Math.floor(x / cell) - firstColumn);
      const rowsOf = [outline[i + 1], outline[next + 1]].map((z) => Math.floor(z / cell) - firstRow);
      for (let row = Math.min(...rowsOf); row <= Math.max(...rowsOf); row++) {
        for (let column = Math.min(...columnsOf); column <= Math.max(...columnsOf); column++) {
          if (row < rows && column < columns) crossed[row * columns + column] = 1;
        }
      }
    }
    const corners = new Map<number, number>();
    const corner = (column: number, row: number) => {
      const key = row * (columns + 1) + column;
      const known = corners.get(key);
      if (known !== undefined) return known;
      const added = addTop((firstColumn + column) * cell, (firstRow + row) * cell, false);
      corners.set(key, added);
      return added;
    };
    const points = Array.from(outline);
    for (let row = 0; row < rows; row++) {
      const z0 = (firstRow + row) * cell;
      const z1 = z0 + cell;
      const strip = clip(clip(points, 1, z0, 1), 1, z1, -1);
      const centre = z0 + cell / 2;
      const crossings: number[] = [];
      for (let i = 0; i < outline.length; i += 2) {
        const next = (i + 2) % outline.length;
        const [za, zb] = [outline[i + 1], outline[next + 1]];
        if (za > centre === zb > centre) continue;
        crossings.push(outline[i] + ((outline[next] - outline[i]) * (centre - za)) / (zb - za));
      }
      for (let column = 0; column < columns; column++) {
        const x0 = (firstColumn + column) * cell;
        if (!crossed[row * columns + column]) {
          if (crossings.filter((x) => x < x0 + cell / 2).length % 2 === 0) continue;
          const [a, b] = [corner(column, row), corner(column + 1, row)];
          const [c, d] = [corner(column, row + 1), corner(column + 1, row + 1)];
          top.face(a, c, b);
          top.face(b, c, d);
          continue;
        }
        const part = clip(clip(strip, 0, x0, 1), 0, x0 + cell, -1);
        if (part.length < 6) continue;
        const contour: THREE.Vector2[] = [];
        for (let i = 0; i < part.length; i += 2) contour.push(new THREE.Vector2(part[i], part[i + 1]));
        const added = contour.map(({ x, y: z }) => {
          const isCorner = (x === x0 || x === x0 + cell) && (z === z0 || z === z1);
          return isCorner
            ? corner(column + (x === x0 ? 0 : 1), row + (z === z0 ? 0 : 1))
            : addTop(x, z, true);
        });
        for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(contour, [])) {
          const [p, q, r] = [contour[a], contour[b], contour[c]];
          const turn = (q.x - p.x) * (r.y - p.y) - (r.x - p.x) * (q.y - p.y);
          if (turn > 0) top.face(added[a], added[c], added[b]);
          else if (turn < 0) top.face(added[a], added[b], added[c]);
        }
      }
    }

    // The sides, with the outward direction on the right of a clockwise walk.
    const outward = area > 0 ? 1 : -1;
    for (let i = 0; i < outline.length; i += 2) {
      const next = (i + 2) % outline.length;
      const [ax, az, bx, bz] = [outline[i], outline[i + 1], outline[next], outline[next + 1]];
      const length = Math.hypot(bx - ax, bz - az);
      if (!length) continue;
      const normal: [number, number, number] = [((bz - az) / length) * outward, 0, (-(bx - ax) / length) * outward];
      const parts = Math.ceil(length / cell);
      for (let part = 0; part < parts; part++) {
        const ends = [part / parts, (part + 1) / parts].map((share) => {
          const [x, z] = [ax + (bx - ax) * share, az + (bz - az) * share];
          const [u, v] = [x, z * aspect];
          return [
            top.vertex(worldX(x), 0, worldZ(z), normal, u, v, WALL_SHADE),
            top.vertex(worldX(x), sample(x, z), worldZ(z), normal, u, v, WALL_SHADE),
          ];
        });
        const [[a, b], [c, d]] = outward > 0 ? ends : [ends[1], ends[0]];
        top.face(a, b, c);
        top.face(b, d, c);
      }
      const ends = [
        [ax, az],
        [bx, bz],
      ].map(([x, z]) => [
        base.vertex(worldX(x), 0, worldZ(z), normal, 0, 0, 1),
        base.vertex(worldX(x), 1, worldZ(z), normal, 0, 0, 1),
      ]);
      const [[a, b], [c, d]] = outward > 0 ? ends : [ends[1], ends[0]];
      base.face(a, b, c);
      base.face(b, d, c);
    }

    return {
      top: top.build(),
      base: base.build(),
      x: worldX((left + right) / 2),
      z: worldZ((back + front) / 2),
    };
  });
}
