import { Group, type Mesh, type Object3D } from "three";
import { letteringGeometry } from "./lettering";
import { houseKey, keyRing, type KeyringModel, partNamed, partsOf, solid, type Workshop } from "./model";
import { createKey, type SpringKey } from "./spring";

const PITCH = 19.05;
const MAX_KEYS = 4;
const MIN_KEYS = 2;
const TRAVEL = 4;

interface LetterKey {
  group: Group;
  cap: Group;
  key: SpringKey;
  letter: string;
  mesh: Mesh | null;
}

/** Mechanical keys in a row, a letter on each. The body is as long as the name. */
export function clicker(workshop: Workshop): KeyringModel {
  const { materials, font } = workshop;
  const group = new Group();
  const fittings = new Group();
  group.add(fittings);
  let keys: LetterKey[] = [];
  let body: Mesh | null = null;
  let pressed: SpringKey | null = null;
  let nextToTap = 0;
  let isFirst = true;

  const setLetter = (item: LetterKey, letter: string) => {
    item.letter = letter;
    item.mesh?.geometry.dispose();
    item.mesh?.removeFromParent();
    item.mesh = null;
    if (!letter) return;
    item.mesh = solid(letteringGeometry(font, { text: letter, size: 8, depth: 0.65, maxWidth: 13 }), materials.b);
    item.mesh.position.set(0, "ЙЁ".includes(letter) ? -0.9 : 0, 23.6);
    item.cap.add(item.mesh);
  };

  const rebuild = (count: number) => {
    body?.removeFromParent();
    const bodyGeometry =
      count === 3 ? partNamed(workshop, "kliker", "h3") : partsOf(workshop, `kliker${count}`)[0].geometry;
    body = solid(bodyGeometry, materials.a);
    group.add(body);
    keys.forEach((item) => {
      item.mesh?.geometry.dispose();
      item.group.removeFromParent();
    });
    keys = Array.from({ length: count }, (_, index) => {
      const place = new Group();
      const cap = new Group();
      cap.add(
        solid(partNamed(workshop, "kliker", "cap"), materials.a),
        solid(partNamed(workshop, "kliker", "stem"), materials.dark),
      );
      place.position.x = (index - (count - 1) / 2) * PITCH;
      place.add(solid(partNamed(workshop, "kliker", "sw"), materials.dark), cap);
      group.add(place);
      return { group: place, cap, key: createKey(workshop, 1.05 + 0.09 * index), letter: "", mesh: null };
    });
    const edge = ((count - 1) * PITCH + 20.6) / 2;
    fittings.clear();
    fittings.add(
      keyRing(workshop, [edge + 3.6, 0, 5.55], [0, 1, 0], [1, 0, -0.36]),
      houseKey(workshop, [edge + 25.2, -3, 1.6], -1.9, 0.02),
    );
    model.radius = 27 + 6 * count;
    model.center = [7, -4, 9];
    model.shadow = [0, 0, edge + 9, 17];
  };

  const model: KeyringModel = {
    group,
    center: [5, -4, 9],
    radius: 42,
    yaw: 0.34,
    pitch: 0.72,
    floor: 0,
    shadow: [0, 0, 40, 17],
    cursor: "pointer",
    update: ({ text }) => {
      const letters = Array.from(text.trim()).slice(0, MAX_KEYS);
      const count = Math.max(MIN_KEYS, letters.length);
      if (count !== keys.length) rebuild(count);
      keys.forEach((item, index) => {
        const letter = letters[index] ?? "";
        if (item.letter === letter) return;
        setLetter(item, letter);
        if (!isFirst) item.key.tap(true);
      });
      isFirst = false;
    },
    act: () => keys[nextToTap++ % keys.length].key.tap(),
    intro: () => keys.forEach(({ key }, index) => window.setTimeout(() => key.tap(true), 130 * index)),
    down: (ray) => {
      const [hit] = ray.intersectObjects(
        keys.map((item) => item.group),
        true,
      );
      let object: Object3D | null = hit?.object ?? null;
      while (object && !keys.some((item) => item.group === object)) object = object.parent;
      const target = keys.find((item) => item.group === object);
      if (!target) return false;
      pressed = target.key;
      pressed.press();
      return true;
    },
    move: () => {},
    up: () => {
      pressed?.release();
      pressed = null;
    },
    step: (dt) => {
      let isMoving = false;
      for (const { key, cap } of keys) {
        isMoving = key.step(dt) || isMoving;
        cap.position.z = -TRAVEL * key.travel;
      }
      return isMoving;
    },
  };
  return model;
}
