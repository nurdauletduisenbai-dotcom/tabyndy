import {
  type BufferGeometry,
  ExtrudeGeometry,
  Group,
  type Material,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  type Raycaster,
  Shape,
  Vector3,
} from "three";
import type { Font } from "./lettering";
import type { KeyringMaterials } from "./materials";
import type { Part } from "./parts-file";
import { createKey } from "./spring";

export type Triple = [x: number, y: number, z: number];

/** What the visitor chose. */
export interface KeyringState {
  text: string;
  main: string;
  accent: string;
  place: string;
}

/** What a model gets from the scene. Sizes everywhere are millimetres, z points up. */
export interface Workshop {
  materials: KeyringMaterials;
  font: Font;
  parts: Record<string, Part[] | undefined>;
  click: (pitch?: number, volume?: number) => void;
  /** Puts a word into the hint above the model. */
  say: (text: string) => void;
  wake: () => void;
}

export interface KeyringModel {
  group: Group;
  /** What the camera looks at, and how much around it must stay in view. */
  center: Triple;
  radius: number;
  yaw: number;
  pitch: number;
  floor: number;
  /** Soft shadow under the model: centre and half sizes. */
  shadow: [x: number, y: number, halfWidth: number, halfDepth: number];
  /** A drag that starts on the model never turns the camera. */
  keepsDrag?: boolean;
  /** Dragging it by touch must not scroll the page. */
  blocksScroll?: boolean;
  cursor: "pointer" | "grab";
  update: (state: KeyringState) => void;
  act: () => void;
  /** A small silent move after the model appears. */
  intro: () => void;
  /** Returns whether the pointer took hold of the model. */
  down: (ray: Raycaster) => boolean;
  move: (dx: number, dy: number, ray: Raycaster) => void;
  up: () => void;
  /** Returns whether the model is still moving. */
  step: (dt: number) => boolean;
}

export function partsOf({ parts }: Workshop, file: string): Part[] {
  const list = parts[file];
  if (!list) throw new Error(`The model ${file} is not loaded`);
  return list;
}

export function partNamed(workshop: Workshop, file: string, name: string): BufferGeometry {
  const part = partsOf(workshop, file).find((item) => item.name === name);
  if (!part) throw new Error(`No part ${name} in ${file}`);
  return part.geometry;
}

export function solid(geometry: BufferGeometry, material: Material) {
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** The split ring, threaded through a hole whose axis is `axis`, hanging out towards `outwards`. */
export function keyRing(workshop: Workshop, hole: Triple, axis: Triple, outwards: Triple) {
  const out = new Vector3(...outwards).normalize();
  const across = new Vector3(...axis).normalize();
  const back = out.clone().negate();
  const group = new Group();
  group.add(solid(partsOf(workshop, "kolco")[0].geometry, workshop.materials.steel));
  group.quaternion.setFromRotationMatrix(
    new Matrix4().makeBasis(across, back, new Vector3().crossVectors(across, back)),
  );
  group.position.set(...hole).addScaledVector(out, 11.8);
  return group;
}

export function houseKey(workshop: Workshop, position: Triple, turn: number, tilt: number) {
  const key = solid(partsOf(workshop, "klyuch")[0].geometry, workshop.materials.steel);
  key.position.x = 3.2;
  const group = new Group();
  group.add(key);
  group.rotation.set(0, tilt, turn, "ZYX");
  group.position.set(...position);
  return group;
}

const standMaterial = new MeshStandardMaterial({ color: "#dfe1e3", roughness: 0.85 });

/** A block with rounded corners under the model, its top at zero. */
export function stand(width: number, depth: number, height: number, radius: number) {
  const [x, y] = [width / 2, depth / 2];
  const outline = new Shape();
  outline.moveTo(-x + radius, -y);
  outline.lineTo(x - radius, -y);
  outline.absarc(x - radius, -y + radius, radius, -Math.PI / 2, 0, false);
  outline.lineTo(x, y - radius);
  outline.absarc(x - radius, y - radius, radius, 0, Math.PI / 2, false);
  outline.lineTo(-x + radius, y);
  outline.absarc(-x + radius, y - radius, radius, Math.PI / 2, Math.PI, false);
  outline.lineTo(-x, -y + radius);
  outline.absarc(-x + radius, -y + radius, radius, Math.PI, 1.5 * Math.PI, false);
  const geometry = new ExtrudeGeometry(outline, {
    depth: height - 1,
    bevelEnabled: true,
    bevelThickness: 0.5,
    bevelSize: 0.5,
    bevelSegments: 3,
    curveSegments: 40,
  });
  geometry.translate(0, 0, -height + 0.5);
  return solid(geometry, standMaterial);
}

/** A model whose whole top is one key. */
export function pressable(workshop: Workshop, top: Group, travel: number, pitch: number) {
  const key = createKey(workshop, pitch);
  return {
    act: () => key.tap(),
    intro: () => key.tap(true),
    down: (ray: Raycaster) => {
      if (!ray.intersectObject(top, true).length) return false;
      key.press();
      return true;
    },
    move: () => {},
    up: () => key.release(),
    step: (dt: number) => {
      const isMoving = key.step(dt);
      top.position.z = -travel * key.travel;
      return isMoving;
    },
  };
}
