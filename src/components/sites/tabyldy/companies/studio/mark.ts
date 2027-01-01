import { areaOf, isInside, type Point, simplify, traceOutlines } from "./outlines";

export interface MarkShape {
  outer: Point[];
  holes: Point[][];
  color: string;
}

/** A logo or a word as flat outlines, one unit high and centred. */
export interface Mark {
  /** Width when the height is 1. */
  width: number;
  /** Smallest first. */
  shapes: MarkShape[];
  /** For a single line of text: font size and the middle of the capitals, so that all names match. */
  type?: { size: number; middle: number };
}

/** Why a file cannot be used as a logo. */
export class MarkError extends Error {
  constructor(readonly problem: "open" | "photo" | "empty") {
    super(`Logo: ${problem}`);
  }
}

/** Outlines of these get smoothed until this many points are left. */
const MAX_POINTS = 2600;
const MAX_TOLERANCE = 2;
/** Specks smaller than this, in square pixels, are dropped. */
const MIN_AREA = 5;

interface OutlineOptions {
  tolerance: number;
  color: string | ((loop: Point[]) => string);
  /** Font size and the middle of the capitals, in pixels from the top. */
  type?: { size: number; middle: number };
}

function toMark(
  coverage: Float32Array,
  width: number,
  height: number,
  { tolerance, color, type }: OutlineOptions,
): Mark | null {
  const loops = traceOutlines(coverage, width, height).filter((loop) => Math.abs(areaOf(loop)) > MIN_AREA);
  const count = (list: Point[][]) => list.reduce((sum, loop) => sum + loop.length, 0);
  let allowed = tolerance;
  let simple = loops.map((loop) => simplify(loop, allowed));
  while (count(simple) > MAX_POINTS && allowed < MAX_TOLERANCE) {
    allowed *= 1.35;
    simple = loops.map((loop) => simplify(loop, allowed));
  }
  if (count(simple) > 1.6 * MAX_POINTS) return null;
  simple = simple.filter((loop) => loop.length > 2);
  if (!simple.length) return null;

  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const [x, y] of simple.flat()) {
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  const unit = bottom - top;
  const middle = (top + bottom) / 2;
  const normalize = (loop: Point[]) =>
    loop.map(([x, y]): Point => [(x - (left + right) / 2) / unit, (middle - y) / unit]);

  const shapes = simple
    .filter((loop) => areaOf(loop) < 0)
    .map((loop): MarkShape => ({
      outer: normalize(loop),
      holes: [],
      color: typeof color === "string" ? color : color(loop),
    }))
    .sort((a, b) => areaOf(a.outer) - areaOf(b.outer));
  for (const hole of simple.filter((loop) => areaOf(loop) > 0).map(normalize)) {
    shapes.find(({ outer }) => isInside(hole[0], outer))?.holes.push(hole);
  }
  if (!shapes.length) return null;
  return {
    width: (right - left) / unit,
    shapes,
    ...(type && { type: { size: type.size / unit, middle: (middle - type.middle) / unit } }),
  };
}

function createContext(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("The browser has no 2D canvas");
  return context;
}

/** Splits a long name in two lines, as evenly as the words allow. */
function splitLines(words: string[]) {
  let best: string[] = [];
  let shortest = Infinity;
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const longest = Math.max(...lines.map((line) => line.length));
    if (longest < shortest) [shortest, best] = [longest, lines];
  }
  return best;
}

interface TextOptions {
  font: string;
  color: string;
  size?: number;
  /** Names and headings always stay on one line. */
  oneLine?: boolean;
}

export function traceText(text: string, { font, color, size = 120, oneLine = false }: TextOptions): Mark | null {
  const words = text.trim().split(/\s+/);
  const whole = words.join(" ");
  const lines = !oneLine && words.length > 1 && whole.length > 9 ? splitLines(words) : [whole];
  const style = `700 ${size}px ${font}`;
  const ruler = createContext(1, 1);
  ruler.font = style;
  const width = Math.ceil(Math.max(...lines.map((line) => ruler.measureText(line).width)) + 0.4 * size);
  const height = Math.ceil(size * (0.55 + 1.02 * lines.length));
  if (!whole || width > 24 * size) return null;

  const context = createContext(width, height);
  context.font = style;
  context.textAlign = "center";
  lines.forEach((line, index) => context.fillText(line, width / 2, size * (1.02 + 1.02 * index)));
  const pixels = context.getImageData(0, 0, width, height).data;
  const coverage = Float32Array.from({ length: width * height }, (_, i) => pixels[4 * i + 3] / 255);
  return toMark(coverage, width, height, {
    tolerance: size / 380,
    color,
    type: lines.length === 1 ? { size, middle: 0.67 * size } : undefined,
  });
}

const SVG = "image/svg+xml";
/** SVG files are drawn this large before they are measured. */
const SVG_SIDE = 800;

/** Browsers draw an SVG without width and height very small, so both are set from its view box. */
async function withSvgSize(file: Blob): Promise<Blob> {
  if (file.type !== SVG) return file;
  const parsed = new DOMParser().parseFromString(await file.text(), SVG);
  const root = parsed.documentElement;
  const [, , width, height] = root.getAttribute("viewBox")?.trim().split(/[\s,]+/).map(Number) ?? [];
  if (root.nodeName !== "svg" || !(width > 0) || !(height > 0)) return file;
  const scale = SVG_SIDE / Math.max(width, height);
  root.setAttribute("width", String(width * scale));
  root.setAttribute("height", String(height * scale));
  return new Blob([new XMLSerializer().serializeToString(parsed)], { type: SVG });
}

async function openImage(file: Blob) {
  const url = URL.createObjectURL(await withSvgSize(file));
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    return image;
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
}

const LOGO_SIDE = 380;
const PADDING = 3;
/** Colours this far apart are different. */
const EDGE_DISTANCE = 60;

type Rgb = [red: number, green: number, blue: number];

const colorDistance = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** A little blur keeps the outlines from following single pixels. */
function soften(values: Float32Array, width: number, height: number) {
  const soft = new Float32Array(values.length);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const sides = values[i - 1] + values[i + 1] + values[i - width] + values[i + width];
      const corners =
        values[i - width - 1] + values[i - width + 1] + values[i + width - 1] + values[i + width + 1];
      soft[i] = (4 * values[i] + 2 * sides + corners) / 16;
    }
  }
  return soft;
}

/** Finds the logo on a transparent or a plain background. Photographs are turned down. */
export async function traceImage(file: Blob): Promise<Mark> {
  const image = await openImage(file).catch(() => {
    throw new MarkError("open");
  });
  if (!image.naturalWidth || !image.naturalHeight) throw new MarkError("open");

  const scale = LOGO_SIDE / Math.max(image.naturalWidth, image.naturalHeight);
  const innerWidth = Math.max(1, Math.round(image.naturalWidth * scale));
  const innerHeight = Math.max(1, Math.round(image.naturalHeight * scale));
  const width = innerWidth + 2 * PADDING;
  const height = innerHeight + 2 * PADDING;
  const context = createContext(width, height);
  context.imageSmoothingQuality = "high";
  context.drawImage(image, PADDING, PADDING, innerWidth, innerHeight);
  const { data } = context.getImageData(0, 0, width, height);
  const colorAt = (x: number, y: number): Rgb => {
    const i = (y * width + x) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const forEachPixel = (visit: (x: number, y: number) => void) => {
    for (let y = PADDING; y < height - PADDING; y++) {
      for (let x = PADDING; x < width - PADDING; x++) visit(x, y);
    }
  };

  let [clear, solid, white] = [0, 0, 0];
  forEachPixel((x, y) => {
    const alpha = data[(y * width + x) * 4 + 3];
    if (alpha < 40) clear++;
    if (alpha <= 128) return;
    solid++;
    if (Math.min(...colorAt(x, y)) > 225) white++;
  });
  const isTransparent = clear > innerWidth * innerHeight * 0.02;
  // White paper around a coloured logo inside a transparent picture is background too.
  const hasWhitePaper = solid > 0 && white / solid > 0.02 && white / solid < 0.6;

  const [near, farX, farY] = [PADDING + 2, width - PADDING - 3, height - PADDING - 3];
  const corners = [colorAt(near, near), colorAt(farX, near), colorAt(near, farY), colorAt(farX, farY)];
  const background = [0, 1, 2].map((channel) => {
    const values = corners.map((color) => color[channel]).sort((a, b) => a - b);
    return (values[1] + values[2]) / 2;
  }) as Rgb;

  if (!isTransparent) {
    let [different, checked] = [0, 0];
    const check = (x: number, y: number) => {
      checked++;
      if (colorDistance(colorAt(x, y), background) > EDGE_DISTANCE) different++;
    };
    for (let x = 4; x < width - 4; x += 3) [4, height - 5].forEach((y) => check(x, y));
    for (let y = 4; y < height - 4; y += 3) [4, width - 5].forEach((x) => check(x, y));
    if (different / checked > 0.35) throw new MarkError("photo");
  }

  const coverage = new Float32Array(width * height);
  let isAnythingThere = false;
  forEachPixel((x, y) => {
    const i = y * width + x;
    const color = colorAt(x, y);
    let value = data[4 * i + 3] / 255;
    if (!isTransparent) {
      value = Math.min(1, Math.max(0, (colorDistance(color, background) - 18) / 60));
    } else if (hasWhitePaper) {
      value *= Math.min(1, (255 - Math.min(...color)) / 60);
    }
    coverage[i] = value;
    if (value > 0.9) isAnythingThere = true;
  });
  if (!isAnythingThere) throw new MarkError("empty");

  /** The commonest colour inside an outline. */
  const mainColor = (loop: Point[]) => {
    const xs = loop.map(([x]) => x);
    const ys = loop.map(([, y]) => y);
    const [left, right] = [Math.ceil(Math.min(...xs)), Math.max(...xs)];
    const [top, bottom] = [Math.ceil(Math.min(...ys)), Math.max(...ys)];
    const step = Math.max(1, Math.floor(Math.max(right - left, bottom - top) / 60));
    const totals = new Map<number, { sum: Rgb; count: number }>();
    for (let y = top; y <= bottom; y += step) {
      for (let x = left; x <= right; x += step) {
        if (coverage[y * width + x] < 0.95 || !isInside([x, y], loop)) continue;
        const color = colorAt(x, y);
        const [red, green, blue] = color.map((channel) => channel >> 5);
        const key = (red << 10) | (green << 5) | blue;
        const total = totals.get(key) ?? { sum: [0, 0, 0] as Rgb, count: 0 };
        color.forEach((channel, i) => (total.sum[i] += channel));
        total.count++;
        totals.set(key, total);
      }
    }
    const [most] = [...totals.values()].sort((a, b) => b.count - a.count);
    if (!most) return "#14171a";
    const hex = most.sum.map((sum) => Math.round(sum / most.count).toString(16).padStart(2, "0"));
    return `#${hex.join("")}`;
  };

  const mark = toMark(soften(coverage, width, height), width, height, { tolerance: 0.32, color: mainColor });
  if (!mark) throw new MarkError("photo");
  return mark;
}
