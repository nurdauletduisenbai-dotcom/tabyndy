import { Group, type Mesh } from "three";
import { letteringGeometry } from "./lettering";
import { houseKey, keyRing, type KeyringModel, partsOf, pressable, solid, stand, type Workshop } from "./model";

/** The yurt: the dome goes down as a whole. */
export function yurt(workshop: Workshop): KeyringModel {
  const group = new Group();
  const dome = new Group();
  for (const { name, role, geometry } of partsOf(workshop, "yurta")) {
    (name.startsWith("m_") ? dome : group).add(solid(geometry, workshop.materials[role]));
  }
  group.add(
    dome,
    stand(45, 45, 10, 22.4),
    keyRing(workshop, [19.4, 0, 3.2], [0, 0, 1], [1, 0, 0.12]),
    houseKey(workshop, [31.4, 0.2, -8.4], -1.45, 0.05),
  );
  return {
    group,
    center: [4, -2, 9.5],
    radius: 35,
    yaw: 0.42,
    pitch: 0.42,
    floor: -10,
    shadow: [0, 0, 31, 31],
    cursor: "pointer",
    update: () => {},
    ...pressable(workshop, dome, 3.2, 1),
  };
}

/** The mountain: the relief of the chosen peak is the key, with a line of text on the front. */
export function mountain(workshop: Workshop): KeyringModel {
  const { materials, font, parts } = workshop;
  const group = new Group();
  const relief = new Group();
  let shownPlace = "";
  let shownText = "";
  let letters: Mesh | null = null;
  group.add(
    solid(partsOf(workshop, "gora_korpus")[0].geometry, materials.c),
    relief,
    stand(50, 50, 10, 9),
    keyRing(workshop, [20.6, 20.6, 2.4], [0, 0, 1], [1, 0.35, 0.05]),
    houseKey(workshop, [31.8, 24.5, -8.6], -0.9, 0.04),
  );
  return {
    group,
    center: [5, 0, 10],
    radius: 38,
    yaw: 0.5,
    pitch: 0.46,
    floor: -10,
    shadow: [0, 0, 30, 30],
    cursor: "pointer",
    update: ({ place, text }) => {
      const peak = parts[`gora_${place}`];
      if (place !== shownPlace && peak) {
        shownPlace = place;
        relief.clear();
        relief.add(...peak.map(({ geometry, role }) => solid(geometry, materials[role])));
      }
      if (text === shownText) return;
      shownText = text;
      letters?.geometry.dispose();
      letters?.removeFromParent();
      letters = null;
      if (!text.trim()) return;
      letters = solid(
        letteringGeometry(font, { text: text.trim(), size: 5, depth: 0.7, maxWidth: 28 }),
        materials.white,
      );
      letters.rotation.x = Math.PI / 2;
      letters.position.set(0, -18.2, 4.7);
      group.add(letters);
    },
    ...pressable(workshop, relief, 3.2, 0.86),
  };
}
