import { BufferAttribute, BufferGeometry } from "three";

/** The plastic or metal a part is printed in. */
export type MaterialRole = "a" | "b" | "c" | "white" | "ink" | "dark" | "steel";

export interface Part {
  name: string;
  role: MaterialRole;
  geometry: BufferGeometry;
}

interface PartHeader {
  n: string;
  r: MaterialRole;
  /** Vertices and indices. */
  v: number;
  i: number;
  /** Lowest corner and size of the box the positions are measured in. */
  lo: [number, number, number];
  sc: [number, number, number];
}

const POSITION_STEPS = 16383;

const files = new Map<string, Promise<Part[]>>();

/**
 * Models are cut from the print files. After a length and a JSON header each part stores position and
 * shading as int16 differences, normals as int8 differences, then indices counted back from the
 * highest one used so far.
 */
function decode(buffer: ArrayBuffer): Part[] {
  const headerLength = new DataView(buffer).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, headerLength))) as {
    parts: PartHeader[];
  };
  const start = 4 + headerLength;
  let offset = start;

  return header.parts.map(({ n, r, v: vertexCount, i: indexCount, lo, sc }) => {
    const positions = new Float32Array(3 * vertexCount);
    const normals = new Float32Array(3 * vertexCount);
    const shading = new Float32Array(vertexCount);

    const packed = new Int16Array(buffer.slice(offset, offset + 8 * vertexCount));
    offset += 8 * vertexCount;
    for (let axis = 0; axis < 4; axis++) {
      let value = 0;
      for (let vertex = 0; vertex < vertexCount; vertex++) {
        value += packed[axis * vertexCount + vertex];
        if (axis < 3) positions[3 * vertex + axis] = lo[axis] + (value / POSITION_STEPS) * sc[axis];
        else shading[vertex] = value / 255;
      }
    }

    const packedNormals = new Int8Array(buffer, offset, 3 * vertexCount);
    offset += 3 * vertexCount;
    offset += 3 & -(offset - start);
    for (let axis = 0; axis < 3; axis++) {
      let value = 0;
      for (let vertex = 0; vertex < vertexCount; vertex++) {
        // Differences wrap around the int8 range.
        value = ((value + packedNormals[axis * vertexCount + vertex] + 128) & 255) - 128;
        normals[3 * vertex + axis] = value / 127;
      }
    }

    const indices = new Uint32Array(buffer.slice(offset, offset + 4 * indexCount));
    offset += 4 * indexCount;
    let highest = 0;
    for (let index = 0; index < indices.length; index++) {
      const value = highest - indices[index];
      indices[index] = value;
      if (value === highest) highest++;
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new BufferAttribute(normals, 3));
    geometry.setAttribute("aShade", new BufferAttribute(shading, 1));
    geometry.setIndex(new BufferAttribute(indices, 1));
    return { name: n, role: r, geometry };
  });
}

async function download(name: string) {
  const response = await fetch(`/sites/tabyldy/brelki/${name}.bin`);
  if (!response.ok || !response.body) throw new Error(`Could not load the model ${name}`);
  const unpacked = response.body.pipeThrough(new DecompressionStream("gzip"));
  return decode(await new Response(unpacked).arrayBuffer());
}

/** Each file is downloaded once per visit; a failed download can be tried again. */
export function loadParts(name: string): Promise<Part[]> {
  const known = files.get(name);
  if (known) return known;
  const file = download(name);
  files.set(name, file);
  file.catch(() => files.delete(name));
  return file;
}
