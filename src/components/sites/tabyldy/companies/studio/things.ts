import {
  type BufferGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Shape,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import type { ThingId } from "./ideas";
import type { Mark } from "./mark";
import type { ModelId, PartRole, ThingsFile } from "./things-file";

export type BodyColor = "white" | "black" | "grey";

/** What the visitor set up; everything on the stage is made from it. */
export interface Look {
  mark: Mark;
  /** One for every piece, repeated when there are more pieces. */
  names: Mark[];
  /** The heading of an award. */
  title: Mark | null;
  body: BodyColor;
  /** Large batches are drawn with fewer triangles. */
  isLight: boolean;
}

export interface ThingPart {
  geometry: BufferGeometry;
  color: Color;
  isMetal?: boolean;
  /** Drops a shadow in large batches too. */
  isBulky?: boolean;
  /** Only on the piece that gets this name. */
  name?: number;
  /** Hair: another colour for every person. */
  isHair?: boolean;
  /** Only on every second piece. */
  isEverySecond?: boolean;
}

export interface Thing {
  parts: ThingPart[];
  size: Vector3;
}

const bodyColors: Record<BodyColor, string> = { white: "#f4f3f0", black: "#232528", grey: "#8f959b" };
const STEEL = "#b9bdc2";
const LIGHT = "#f4f3f0";
const INK = "#1d1f22";

const roleColors: Partial<Record<PartRole, string>> = {
  metal: STEEL,
  glass: "#434d58",
  skin: "#e9b792",
  hair: "#4b3428",
  shoe: "#fbfaf7",
  beak: "#e2761b",
  green: "#4f8a58",
  wood: "#7a5a3c",
  soil: "#5a4436",
  ink: INK,
};

/** These keep their own colour whatever colour the visitor picks. */
const keepsOwnColor = new Set<ModelId>(["cactus", "pens", "heap", "cup"]);

const channels = (color: Color) => color.getRGB({ r: 0, g: 0, b: 0 }, SRGBColorSpace);
const lightness = (color: Color) => color.getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace);

function colorDistance(first: Color, second: Color) {
  const [a, b] = [channels(first), channels(second)];
  return Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
}

/** The colour itself when it can be seen on the background, otherwise black or white. */
function visibleOn(color: string, background: string) {
  const [own, back] = [new Color(color), new Color(background)];
  if (colorDistance(own, back) > 0.33) return own;
  return new Color(lightness(back).l < 0.5 ? LIGHT : INK);
}

/** The most vivid colour of the logo, or orange when it has none. */
export function accentOf(mark: Mark) {
  let accent = "#e5600f";
  let vividness = 0.35;
  for (const { color } of mark.shapes) {
    const { s, l } = lightness(new Color(color));
    const own = s * (1 - Math.abs(2 * l - 1));
    if (own > vividness) [vividness, accent] = [own, color];
  }
  return accent;
}

function roundedPlate(width: number, height: number, radius: number) {
  const plate = new Shape();
  const [x, y] = [width / 2, height / 2];
  const quarter = Math.PI / 2;
  plate.moveTo(radius - x, -y);
  plate.lineTo(x - radius, -y).absarc(x - radius, radius - y, radius, -quarter, 0, false);
  plate.lineTo(x, y - radius).absarc(x - radius, y - radius, radius, 0, quarter, false);
  plate.lineTo(radius - x, y).absarc(radius - x, y - radius, radius, quarter, 2 * quarter, false);
  plate.lineTo(-x, radius - y).absarc(radius - x, radius - y, radius, 2 * quarter, 3 * quarter, false);
  return plate;
}

/** A plate with softened edges, standing upright with its back at zero. */
const extrude = (shape: Shape, depth: number, bevel: number, curveSegments = 8) =>
  new ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 2,
    curveSegments,
  }).translate(0, 0, bevel);

const layDown = (geometry: BufferGeometry) => geometry.rotateX(-Math.PI / 2);

function hole(x: number, y: number, radius: number) {
  const path = new Path();
  path.absarc(x, y, radius, 0, 2 * Math.PI, true);
  return path;
}

/** Colours closer than this are printed as one, and no more than three are printed at all. */
const SAME_COLOR = 0.16;
const MAX_COLORS = 3;

interface RaisedOptions {
  width: number;
  height: number;
  depth: number;
  bevel?: number;
  /** Font size to use instead of the largest one that fits. */
  typeSize?: number;
}

/** The mark as raised plastic, one piece for every colour. */
export function raise(mark: Mark, { width, height, depth, bevel = 0, typeSize }: RaisedOptions) {
  const isType = typeSize !== undefined && mark.type;
  const scale = isType ? typeSize / mark.type!.size : Math.min(height, width / mark.width);
  const shift = isType ? -mark.type!.middle : 0;
  const place = (points: [number, number][]) =>
    points.map(([x, y]) => new Vector2(x * scale, (y + shift) * scale));

  const groups: { color: string; parsed: Color; shapes: Shape[] }[] = [];
  for (const { outer, holes, color } of [...mark.shapes].reverse()) {
    const shape = new Shape(place(outer));
    shape.holes = holes.map((points) => new Path(place(points)));
    const parsed = new Color(color);
    const [closest] = [...groups].sort(
      (a, b) => colorDistance(a.parsed, parsed) - colorDistance(b.parsed, parsed),
    );
    const isClose = closest && colorDistance(closest.parsed, parsed) < SAME_COLOR;
    if (closest && (isClose || groups.length >= MAX_COLORS)) closest.shapes.push(shape);
    else groups.push({ color, parsed, shapes: [shape] });
  }
  return groups.map(({ color, shapes }) => ({
    color,
    geometry: new ExtrudeGeometry(
      shapes,
      bevel
        ? {
            depth: depth - bevel,
            bevelEnabled: true,
            bevelThickness: bevel,
            bevelSize: bevel,
            bevelOffset: -bevel,
            bevelSegments: 1,
          }
        : { depth, bevelEnabled: false },
    ),
  }));
}

type Place = (geometry: BufferGeometry) => BufferGeometry;

const isModel = (id: ThingId, { models }: ThingsFile): id is ModelId => id in models;

/** Builds one thing with the logo and the names on it. Sizes are in millimetres. */
export function buildThing(id: ThingId, look: Look, file: ThingsFile): Thing {
  const { mark, names, title, body, isLight } = look;
  const parts: ThingPart[] = [];
  const base = bodyColors[body];
  const contrast = body === "black" ? bodyColors.grey : bodyColors.black;
  /** Names are printed in the colour of the largest part of the logo. */
  const ink = mark.shapes[mark.shapes.length - 1].color;
  const nameColor = visibleOn(ink, base);
  const curves = isLight ? 4 : 12;

  const add = (geometry: BufferGeometry, color: string | Color, options: Partial<ThingPart> = {}) =>
    parts.push({ geometry, color: new Color(color), ...options });

  const addMark = (options: RaisedOptions, place: Place, background = base) =>
    raise(mark, options).forEach(({ color, geometry }) => add(place(geometry), visibleOn(color, background)));

  /** All names share the font size of the longest one. */
  const addNames = (width: number, height: number, depth: number, place: Place, color = nameColor) => {
    const typeSize = Math.min(
      1.35 * height,
      ...names.map(({ type, width: ownWidth }) => (width * (type?.size ?? 1)) / ownWidth),
    );
    names.forEach((name, index) =>
      raise(name, { width, height, depth, typeSize }).forEach(({ geometry }) =>
        add(place(geometry), color, { name: index }),
      ),
    );
  };

  if (isModel(id, file)) {
    const { own, mark: spot, on = "body", name, parts: modelParts, size } = file.models[id];
    const colorOf = (role: PartRole) => {
      if (role === "body") return base;
      if (role === "own") return own && (body === "white" || keepsOwnColor.has(id)) ? own : base;
      if (role === "dark") return contrast;
      if (role === "accent") return accentOf(mark);
      return roleColors[role] ?? base;
    };
    for (const { role, lod } of modelParts) {
      const isHair = role === "hair" || role === "long";
      add(file.geometry(lod[isLight ? 1 : 0]), isHair ? "#ffffff" : colorOf(role), {
        isHair,
        isEverySecond: role === "long",
        isMetal: role === "metal",
        isBulky: role !== "ink",
      });
    }
    const [x, y, z, width, height, tilt, turn] = spot;
    addMark(
      { width, height, depth: 2, bevel: isLight ? 0 : 0.2 },
      // Sunk a little, so that it holds on to rounded sides too.
      (geometry) => geometry.translate(0, 0, -0.7).rotateZ(turn).rotateX(tilt).translate(x, y, z),
      colorOf(on),
    );
    if (name) {
      const [nameX, nameY, nameZ, nameWidth, nameHeight] = name;
      const onPlinth: Place = (geometry) => geometry.translate(nameX, nameY, nameZ - 0.2);
      addNames(nameWidth, nameHeight, 1.2, onPlinth, visibleOn(ink, contrast));
    }
    return { parts, size: new Vector3(...size) };
  }

  switch (id) {
    case "tag": {
      const plate = roundedPlate(78, 30, 9);
      plate.holes.push(hole(-31, 0, 2.7));
      add(layDown(extrude(plate, 3.4, 0.5, curves)), base, { isBulky: true });
      const ring = new TorusGeometry(10.5, 0.95, isLight ? 5 : 10, isLight ? 20 : 48);
      add(ring.rotateX(0.24 - Math.PI / 2).translate(-41.6, 3, 0), STEEL, { isMetal: true });
      // A compact logo goes left of the name, a wide one above it.
      const isCompact = mark.width < 1.8;
      addMark(
        { width: isCompact ? 18 : 55, height: isCompact ? 17 : 10.5, depth: 1.2, bevel: isLight ? 0 : 0.25 },
        (geometry) => layDown(geometry).translate(isCompact ? -14.5 : 5, 3.4, isCompact ? 0 : -5),
      );
      if (isCompact) addNames(36, 9.5, 1.2, (geometry) => layDown(geometry).translate(16, 3.4, 0));
      else addNames(50, 7.4, 1.2, (geometry) => layDown(geometry).translate(5, 3.4, 7.8));
      return { parts, size: new Vector3(104, 5, 32) };
    }
    case "award": {
      const outline = [[-39, 0], [39, 0], [39, 158], [-39, 122]].map(([x, y]) => new Vector2(x, y));
      add(extrude(new Shape(outline), 24, 1.3).translate(0, 15, -12), base, { isBulky: true });
      add(layDown(extrude(roundedPlate(104, 60, 5), 15, 1.3)), contrast);
      addMark({ width: 56, height: 46, depth: 2.6, bevel: 0.4 }, (geometry) => geometry.translate(0, 98, 12));
      if (title) {
        raise(title, { width: 56, height: 6.2, depth: 1.6 }).forEach(({ geometry }) =>
          add(geometry.translate(0, 55, 12), nameColor),
        );
      }
      addNames(56, 11.5, 1.8, (geometry) => geometry.translate(0, 40, 12));
      return { parts, size: new Vector3(104, 175, 60) };
    }
    case "sign": {
      const markHeight = Math.min(78, 170 / mark.width);
      const width = Math.max(markHeight * mark.width + 36, 96);
      const height = markHeight + 34;
      const lean: Place = (geometry) => geometry.rotateX(-0.12).translate(0, 12, 0);
      const plate = extrude(roundedPlate(width, height, 9), 8, 1);
      add(lean(plate.translate(0, height / 2 - 4, -4)), base, { isBulky: true });
      add(layDown(extrude(roundedPlate(width + 22, 48, 5), 14, 1.3)), contrast);
      addMark({ width: 170, height: 78, depth: 9, bevel: 0.6 }, (geometry) =>
        lean(geometry.translate(0, height / 2, 4)),
      );
      return { parts, size: new Vector3(width + 22, height + 12, 48) };
    }
    case "part": {
      const lid = roundedPlate(116, 76, 8);
      for (let i = 0; i < 6; i++) {
        const slot = new Path();
        slot.absarc(46, 8 * i - 20, 1.7, -Math.PI / 2, Math.PI / 2, false);
        slot.absarc(32, 8 * i - 20, 1.7, Math.PI / 2, 1.5 * Math.PI, false);
        lid.holes.push(slot);
      }
      add(layDown(extrude(roundedPlate(116, 76, 8), 22, 1)), contrast);
      add(layDown(extrude(lid, 9, 1.4)).translate(0, 22.6, 0), base, { isBulky: true });
      for (const x of [-51, 51]) {
        for (const z of [-31, 31]) {
          const screw = new CylinderGeometry(2.7, 2.7, 1.2, isLight ? 10 : 24);
          add(screw.translate(x, 31.9, z), STEEL, { isMetal: true });
        }
      }
      const socket = new CylinderGeometry(6, 6, 12, isLight ? 12 : 32);
      add(socket.rotateX(Math.PI / 2).translate(-30, 11, 40), contrast);
      addMark({ width: 58, height: 40, depth: 1.6, bevel: 0.3 }, (geometry) =>
        layDown(geometry).translate(-13, 31.6, 0),
      );
      return { parts, size: new Vector3(116, 34, 88) };
    }
    default: {
      add(layDown(extrude(roundedPlate(118, 118, 9), 44, 1)), contrast, { isBulky: true });
      const lid = layDown(extrude(roundedPlate(124, 124, 11), 26, 1.6));
      add(lid.translate(0, 40, 0), base, { isBulky: true });
      addMark({ width: 84, height: 70, depth: 2.4, bevel: 0.4 }, (geometry) =>
        layDown(geometry).translate(0, 66, 0),
      );
      return { parts, size: new Vector3(124, 68, 124) };
    }
  }
}
