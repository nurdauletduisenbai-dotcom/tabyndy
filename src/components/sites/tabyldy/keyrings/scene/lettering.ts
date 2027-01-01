import { BufferAttribute, type BufferGeometry, ExtrudeGeometry, ShapePath } from "three";

type Glyph = [advance: number, path: string];

/** Outlines of the printing font: advance width and path of every letter. */
export interface Font {
  cap: number;
  g: Record<string, Glyph | undefined>;
}

const BEVEL = 0.12;

let font: Promise<Font> | null = null;

export function loadFont(): Promise<Font> {
  font ??= fetch("/sites/tabyldy/brelki/font.json")
    .then((response) => response.json() as Promise<Font>)
    .catch((error: unknown) => {
      font = null;
      throw error;
    });
  return font;
}

interface LetteringOptions {
  text: string;
  /** Height of a capital letter, in millimetres. */
  size: number;
  depth: number;
  /** Longer texts shrink to this width. */
  maxWidth?: number;
  align?: "center" | "left";
}

/** Raised letters, as they are printed on the keyring. */
export function letteringGeometry(
  { cap, g: glyphs }: Font,
  { text, size, depth, maxWidth = Infinity, align = "center" }: LetteringOptions,
) {
  const letters = Array.from(text).map((letter): Glyph => glyphs[letter] ?? glyphs[" "] ?? [0, ""]);
  const unscaled = letters.reduce((sum, [advance]) => sum + advance, 0) * (size / cap);
  const scale = (size / cap) * Math.min(1, maxWidth / unscaled);

  const outline = new ShapePath();
  let left = 0;
  for (const [advance, path] of letters) {
    const tokens = path.split(" ");
    let next = 0;
    const number = () => Number(tokens[next++]) * scale;
    while (next < tokens.length) {
      const command = tokens[next++];
      if (command === "m") {
        outline.moveTo(number() + left, number());
      } else if (command === "l") {
        outline.lineTo(number() + left, number());
      } else if (command === "q") {
        const [endX, endY, controlX, controlY] = [number() + left, number(), number() + left, number()];
        outline.quadraticCurveTo(controlX, controlY, endX, endY);
      } else if (!command) {
        break;
      }
    }
    left += advance * scale;
  }

  const geometry = new ExtrudeGeometry(outline.toShapes(), {
    depth: depth - BEVEL,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: 0.08,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geometry.translate(align === "center" ? -left / 2 : 0, (-cap * scale) / 2, 0);
  return withoutShading(geometry);
}

/** Geometry made here has no baked shading: marks it as fully lit. */
export function withoutShading<T extends BufferGeometry>(geometry: T): T {
  const { count } = geometry.attributes.position;
  geometry.setAttribute("aShade", new BufferAttribute(new Float32Array(count).fill(1), 1));
  return geometry;
}
