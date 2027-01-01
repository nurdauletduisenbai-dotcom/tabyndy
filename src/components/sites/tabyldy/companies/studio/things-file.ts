import { BufferAttribute, BufferGeometry } from "three";

export type ModelId =
  | "person" | "stapler" | "duck" | "truck" | "building" | "cactus" | "cup" | "dino" | "pens" | "heap";

/** What a part is made of; "own" is the usual colour of the thing itself. */
export type PartRole =
  | "body" | "own" | "dark" | "accent" | "ink" | "hair" | "long"
  | "metal" | "glass" | "skin" | "shoe" | "beak" | "green" | "wood" | "soil";

/** Where the parts of a mesh start in the file, and how many vertices and indices it has. */
type MeshPlace = [positions: number, normals: number, indices: number, vertexCount: number, indexCount: number];

export interface ModelHeader {
  size: [width: number, height: number, depth: number];
  /** Usual colour of the thing. */
  own?: string;
  /** The logo: centre, largest width and height, tilt and turn. */
  mark: [x: number, y: number, z: number, width: number, height: number, tilt: number, turn: number];
  /** The part the logo lies on. */
  on?: PartRole;
  /** The name: centre, largest width and height. */
  name?: [x: number, y: number, z: number, width: number, height: number];
  /** Every part comes in a full and a light version. */
  parts: { role: PartRole; lod: [full: MeshPlace, light: MeshPlace] }[];
}

export interface ThingsFile {
  models: Record<ModelId, ModelHeader>;
  geometry: (place: MeshPlace) => BufferGeometry;
}

/** Positions are stored in hundredths of a millimetre. */
const POSITION_STEPS = 100;

function read(buffer: ArrayBuffer): ThingsFile {
  const headerLength = new DataView(buffer).getUint32(0, true);
  const start = 4 + headerLength;
  return {
    models: JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, headerLength))) as ThingsFile["models"],
    geometry: ([positions, normals, indices, vertexCount, indexCount]) => {
      const geometry = new BufferGeometry();
      const steps = new Int16Array(buffer, start + positions, 3 * vertexCount);
      geometry.setAttribute(
        "position",
        new BufferAttribute(Float32Array.from(steps, (step) => step / POSITION_STEPS), 3),
      );
      const directions = new Int8Array(buffer, start + normals, 3 * vertexCount).slice();
      geometry.setAttribute("normal", new BufferAttribute(directions, 3, true));
      geometry.setIndex(new BufferAttribute(new Uint16Array(buffer, start + indices, indexCount).slice(), 1));
      return geometry;
    },
  };
}

let file: Promise<ThingsFile> | null = null;

export function loadThings(): Promise<ThingsFile> {
  file ??= fetch("/sites/tabyldy/img/b2b/things.bin")
    .then((response) => {
      if (!response.ok) throw new Error(`Things: HTTP ${response.status}`);
      return response.arrayBuffer();
    })
    .then(read)
    .catch((error: unknown) => {
      file = null;
      throw error;
    });
  return file;
}
