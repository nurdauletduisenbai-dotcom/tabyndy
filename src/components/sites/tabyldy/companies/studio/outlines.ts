export type Point = [x: number, y: number];

/** Signed: the sign tells an outline from a hole. */
export const areaOf = (loop: Point[]) =>
  loop.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = loop[(index + 1) % loop.length];
    return sum + x * nextY - nextX * y;
  }, 0) / 2;

export function isInside([x, y]: Point, loop: Point[]) {
  let inside = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [ax, ay] = loop[i];
    const [bx, by] = loop[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

/** Edges of a cell: top, right, bottom, left. */
const [TOP, RIGHT, BOTTOM, LEFT] = [0, 1, 2, 3];

/** Which edges a line enters and leaves by, for each set of filled corners of a cell. */
const cellLines: number[][] = [
  [],
  [LEFT, TOP],
  [TOP, RIGHT],
  [LEFT, RIGHT],
  [RIGHT, BOTTOM],
  [LEFT, TOP, RIGHT, BOTTOM],
  [TOP, BOTTOM],
  [LEFT, BOTTOM],
  [BOTTOM, LEFT],
  [BOTTOM, TOP],
  [TOP, RIGHT, BOTTOM, LEFT],
  [BOTTOM, RIGHT],
  [RIGHT, LEFT],
  [RIGHT, TOP],
  [TOP, LEFT],
  [],
];

/** Closed lines where the coverage of a picture crosses one half (marching squares). */
export function traceOutlines(coverage: Float32Array, width: number, height: number): Point[][] {
  const next = new Map<number, number>();
  const points = new Map<number, Point>();
  const at = (x: number, y: number) => coverage[y * width + x];

  /** Every edge is shared by two cells, so its point is found once and named by its place. */
  const crossing = (cellX: number, cellY: number, edge: number) => {
    const isVertical = edge === RIGHT || edge === LEFT;
    const x = edge === RIGHT ? cellX + 1 : cellX;
    const y = edge === BOTTOM ? cellY + 1 : cellY;
    const key = (y * width + x) * 2 + Number(isVertical);
    if (!points.has(key)) {
      const start = at(x, y);
      const share = (0.5 - start) / ((isVertical ? at(x, y + 1) : at(x + 1, y)) - start);
      points.set(key, isVertical ? [x, y + share] : [x + share, y]);
    }
    return key;
  };

  for (let y = 0; y < height - 1; y++) {
    for (let x = 0; x < width - 1; x++) {
      const corners =
        Number(at(x, y) > 0.5) |
        (Number(at(x + 1, y) > 0.5) << 1) |
        (Number(at(x + 1, y + 1) > 0.5) << 2) |
        (Number(at(x, y + 1) > 0.5) << 3);
      const lines = cellLines[corners];
      for (let i = 0; i < lines.length; i += 2) {
        next.set(crossing(x, y, lines[i]), crossing(x, y, lines[i + 1]));
      }
    }
  }

  const loops: Point[][] = [];
  while (next.size) {
    const loop: Point[] = [];
    let key = next.keys().next().value;
    while (key !== undefined) {
      const following = next.get(key);
      if (following === undefined) break;
      loop.push(points.get(key)!);
      next.delete(key);
      key = following;
    }
    if (loop.length > 3) loops.push(loop);
  }
  return loops;
}

/** Drops points that lie closer than `tolerance` to the line without them (Douglas–Peucker). */
export function simplify(loop: Point[], tolerance: number): Point[] {
  const kept: Point[] = [];
  const reduce = (from: number, to: number) => {
    const [ax, ay] = loop[from];
    const [bx, by] = loop[to % loop.length];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    let farthest = 0;
    let middle = -1;
    for (let i = from + 1; i < to; i++) {
      const [x, y] = loop[i];
      const distance = Math.abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / length;
      if (distance > farthest) [farthest, middle] = [distance, i];
    }
    if (farthest > tolerance) {
      reduce(from, middle);
      reduce(middle, to);
    } else {
      kept.push(loop[from]);
    }
  };

  // A closed line has no ends: it is split at the point farthest from the first one.
  const [startX, startY] = loop[0];
  let split = 0;
  let longest = 0;
  loop.forEach(([x, y], index) => {
    const distance = Math.hypot(x - startX, y - startY);
    if (distance > longest) [longest, split] = [distance, index];
  });
  reduce(0, split);
  reduce(split, loop.length);
  return kept;
}
