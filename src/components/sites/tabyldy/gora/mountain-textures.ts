import * as THREE from "three";
import type { Stone } from "./pick";
import type { Fit, Relief } from "./relief";
import { SIDE } from "./terrain";

export const ENGRAVING_FONT = '"Ysabeau Office"';
const LETTER_SPACING = [0.26, 0.12];
const CAP_HEIGHT = 0.72;
const LINE_GAP = 3;
/** Bare stone above and below the letters, so they do not smear when the texture is scaled down. */
export const ENGRAVING_MARGIN = 3;

const STONE_WHITE = "#e0dedb";
const ROUTE_RED = "#bc1d2f";

/** Dark specks per 120 × 120 mm of stone, and their radius in mm. */
const SPECKS = 420;
const SPECK_RADIUS = 0.24;

const GRANITE: Record<Stone, { base: string; dark: string; light: string }> = {
  grey: { base: "#8a8f95", dark: "#484b50", light: "#c9ced3" },
  black: { base: "#1d1e20", dark: "#101112", light: "#3b3d40" },
};

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("2D canvas is not available");
  return { canvas, context };
}

function toTexture(canvas: HTMLCanvasElement) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Small repeatable random generator, so the stone looks the same on every visit. */
function randomFrom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/** `zoom` is how much larger the printed model is than the drawing: specks keep their real size. */
function drawSpecks(context: CanvasRenderingContext2D, size: number, seed: number, zoom = 1) {
  const random = randomFrom(seed);
  const scale = size / SIDE / zoom;
  for (let i = 0; i < SPECKS * zoom ** 2; i++) {
    context.fillStyle = `rgb(60 52 44 / ${Math.round(25 + 45 * random())}%)`;
    context.beginPath();
    context.arc(random() * size, random() * size, SPECK_RADIUS * (0.7 + 0.6 * random()) * scale, 0, 2 * Math.PI);
    context.fill();
  }
}

/** Specks alone, on a transparent ground: laid over the walls through their second set of UVs. */
export function speckTexture() {
  const { canvas, context } = makeCanvas(1024, 1024);
  drawSpecks(context, 1024, 19);
  const texture = toTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.channel = 1;
  return texture;
}

/** White stone with fine dark specks, and the red route painted on top. */
export function surfaceTexture({ path, pathHalfWidth }: Relief, zoom: number) {
  const size = 2048;
  const scale = size / SIDE;
  const { canvas, context } = makeCanvas(size, size);
  context.fillStyle = STONE_WHITE;
  context.fillRect(0, 0, size, size);
  drawSpecks(context, size, 7, zoom);
  if (path) {
    context.strokeStyle = ROUTE_RED;
    context.lineWidth = 2 * pathHalfWidth * scale;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    for (let i = 0; i < path.length; i += 2) context.lineTo(path[i] * scale, (SIDE - path[i + 1]) * scale);
    context.stroke();
  }
  return toTexture(canvas);
}

/** Length of a line set 1 mm high, letter-spacing included. */
export function measureLine(text: string, line: 0 | 1) {
  if (!text) return 0;
  const { context } = makeCanvas(1, 1);
  context.font = `800 100px ${ENGRAVING_FONT}`;
  const letters = Array.from(text);
  const width = letters.reduce((sum, letter) => sum + context.measureText(letter).width / 100, 0);
  return width + LETTER_SPACING[line] * (letters.length - 1);
}

export const engravingHeight = ([first, second]: Fit["sizes"]) =>
  2 * ENGRAVING_MARGIN + CAP_HEIGHT * first + (second ? LINE_GAP + CAP_HEIGHT * second : 0);

/** The two engraved lines: dark letters, a shadow on their upper edge and a lit lower edge. */
export function engravingTexture(lines: [string, string], sizes: Fit["sizes"]) {
  const width = 1536;
  const scale = width / SIDE;
  const height = Math.ceil(engravingHeight(sizes) * scale);
  const { canvas, context } = makeCanvas(width, height);
  context.fillStyle = "#fff";

  let baseline = ENGRAVING_MARGIN;
  lines.forEach((text, line) => {
    const size = sizes[line];
    if (!text || !size) return;
    baseline += CAP_HEIGHT * size;
    let x = SIDE / 2 - (measureLine(text, line as 0 | 1) * size) / 2;
    context.font = `800 ${scale * size}px ${ENGRAVING_FONT}`;
    for (const letter of text) {
      context.fillText(letter, scale * x, scale * baseline);
      x += context.measureText(letter).width / scale + LETTER_SPACING[line] * size;
    }
    baseline += LINE_GAP;
  });

  const image = context.getImageData(0, 0, width, height);
  const letters = new Float32Array(width * height);
  for (let i = 0; i < letters.length; i++) letters[i] = image.data[4 * i + 3] / 255;
  const inkAt = (x: number, y: number) => (x < 0 || y < 0 ? 0 : letters[y * width + x]);

  const shade = new THREE.Color();
  const wall = new THREE.Color(STONE_WHITE);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const ink = inkAt(x, y);
      const edgeShadow = ink * (1 - inkAt(x - 3, y - 6));
      const litEdge = Math.max(0, inkAt(x, y - 2) - ink);
      const light = (1 - 0.55 * ink - 0.3 * edgeShadow) * (1 + 0.35 * litEdge);
      shade.copy(wall).multiplyScalar(light).convertLinearToSRGB();
      const at = 4 * (y * width + x);
      image.data[at] = 255 * shade.r;
      image.data[at + 1] = 255 * shade.g;
      image.data[at + 2] = 255 * shade.b;
      image.data[at + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return toTexture(canvas);
}

/** Granite: grains of three tones. One tile covers 40 × 40 mm. */
export function graniteTexture(stone: Stone) {
  const { base, dark: darkGrain, light } = GRANITE[stone];
  const size = 512;
  const { canvas, context } = makeCanvas(size, size);
  const random = randomFrom(31);
  context.fillStyle = base;
  context.fillRect(0, 0, size, size);
  for (let i = 0; i < 5200; i++) {
    const tone = random();
    const dark = tone < 0.32;
    if (dark) context.fillStyle = darkGrain;
    else if (tone < 0.6) context.fillStyle = light;
    else context.fillStyle = base;
    const [x, y, r] = [random() * size, random() * size, dark ? 3 + 5 * random() : 2 + 4 * random()];
    // Drawn on the opposite edges too, so the tile repeats without a seam.
    for (const dx of [-size, 0, size]) {
      for (const dy of [-size, 0, size]) {
        context.beginPath();
        context.ellipse(x + dx, y + dy, r, r * (0.5 + 0.4 * random()), Math.PI * random(), 0, 2 * Math.PI);
        context.fill();
      }
    }
  }
  const texture = toTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1 / 40, 1 / 40);
  return texture;
}

/** Soft dark square used where one object rests on another. */
export function contactShadowTexture(solid: number, fade: number) {
  const size = 128;
  const { canvas, context } = makeCanvas(size, size);
  const image = context.createImageData(size, size);
  const center = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const outside = Math.hypot(
        Math.max(Math.abs(x - center) - solid, 0),
        Math.max(Math.abs(y - center) - solid, 0),
      );
      image.data[4 * (y * size + x) + 3] = 255 * (1 - THREE.MathUtils.smoothstep(outside, 0, fade));
    }
  }
  context.putImageData(image, 0, 0);
  return toTexture(canvas);
}
