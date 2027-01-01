import { BoxGeometry, type BufferGeometry, Group, type Mesh, Quaternion, Sphere, Vector3 } from "three";
import { splitPlate } from "../keyrings";
import { letteringGeometry, withoutShading } from "./lettering";
import { houseKey, keyRing, type KeyringModel, partsOf, solid, type Workshop } from "./model";
import { springStep, vibrate } from "./spring";

const LANES = [-10.5, 0, 10.5];
const GEAR_Y = 6.5;
const LEVER_LENGTH = 20;
const PIVOT_Z = 3.5;
const GEARS = ["Нейтраль", "Первая", "Вторая", "Третья", "Четвёртая", "Пятая", "Шестая"];
/** Beyond this the lever has left the neutral lane. */
const IN_GEAR = 4.2;

const limit = (value: number, max: number) => Math.max(-max, Math.min(max, value));
const nearestLane = (x: number) =>
  LANES.reduce((best, lane) => (Math.abs(lane - x) < Math.abs(best - x) ? lane : best));

/** Odd gears are up, even ones down, two to a lane. */
const gearAt = (x: number, y: number) => 2 * LANES.indexOf(nearestLane(x)) + (y > 0 ? 1 : 2);

/** A gear lever that moves through an H gate, with a number plate on the front. */
export function gearbox(workshop: Workshop): KeyringModel {
  const { materials, font, click, say, wake } = workshop;
  const group = new Group();
  const pivot = new Group();
  const lever = new Group();
  const plate = new Group();
  for (const { name, role, geometry } of partsOf(workshop, "kpp")) {
    const mesh = solid(geometry, materials[role]);
    if (name.startsWith("m_")) {
      mesh.position.z = -PIVOT_Z;
      lever.add(mesh);
    } else {
      group.add(mesh);
    }
  }
  pivot.position.z = PIVOT_Z;
  pivot.add(lever);
  group.add(
    pivot,
    plate,
    keyRing(workshop, [0, 22.6, 5.1], [1, 0, 0], [0, 1, -0.34]),
    houseKey(workshop, [4, 44.6, 1.6], 0.02, 0.02),
  );

  let [x, y, speedX, speedY] = [0, 0, 0, 0];
  let [targetX, targetY] = [0, 0];
  let isHeld = false;
  let shownText = "";
  let chosenGear = 0;
  let spokenGear = 0;
  /** Points the lever still has to pass on its way to a gear. */
  let route: [x: number, y: number][] = [];
  const reach = new Sphere(new Vector3(), 40.5);
  const hand = new Vector3();
  const direction = new Vector3();
  const up = new Vector3(0, 0, 1);
  const turn = new Quaternion();

  const shiftTo = (gear: number) => {
    const lane = LANES[Math.floor((gear - 1) / 2)];
    route = [
      [targetX, 0],
      [lane, 0],
      [lane, gear % 2 ? GEAR_Y : -GEAR_Y],
    ];
    chosenGear = gear;
    wake();
  };

  const addToPlate = (geometry: BufferGeometry, left: number) => {
    const mesh = solid(geometry, materials.ink);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(left, -14.2, 11.6);
    plate.add(mesh);
  };

  return {
    group,
    center: [0, 6, 19],
    radius: 43,
    yaw: -0.5,
    pitch: 0.5,
    floor: 0,
    shadow: [0, 2, 25, 21],
    keepsDrag: true,
    blocksScroll: true,
    cursor: "pointer",
    update: ({ text }) => {
      if (text === shownText) return;
      shownText = text;
      plate.children.forEach((child) => (child as Mesh).geometry.dispose());
      plate.clear();
      const [number, region] = splitPlate(text);
      if (number) {
        const geometry = letteringGeometry(font, {
          text: number,
          size: 4.2,
          depth: 0.4,
          maxWidth: region ? 18.6 : 28,
          align: region ? "left" : "center",
        });
        addToPlate(geometry, region ? -14.2 : 0);
      }
      if (region) {
        addToPlate(letteringGeometry(font, { text: region, size: 4.2, depth: 0.4, maxWidth: 6.4 }), 10.6);
        const divider = new BoxGeometry(0.5, 7.4, 0.4);
        divider.translate(0, 0, 0.2);
        addToPlate(withoutShading(divider), 6.6);
      }
    },
    act: () => shiftTo((chosenGear % 6) + 1),
    intro: () => shiftTo(3),
    down: (ray) => {
      if (!ray.intersectObject(pivot, true).length) return false;
      isHeld = true;
      route = [];
      return true;
    },
    move: (_dx, _dy, { ray }) => {
      pivot.getWorldPosition(reach.center);
      if (!ray.intersectSphere(reach, hand)) ray.closestPointToPoint(reach.center, hand);
      pivot.worldToLocal(hand);
      const scale = LEVER_LENGTH / Math.max(hand.z, 6);
      const handX = limit(hand.x * scale, LANES[2]);
      const handY = limit(hand.y * scale, GEAR_Y);
      if (Math.abs(targetY) > 0.8) {
        targetY = handY;
      } else {
        // In neutral the lever slides sideways and enters a gear only when it is in line with it.
        const lane = nearestLane(handX);
        const entersGear = Math.abs(handY) > 2 && Math.abs(x - lane) < 1.6;
        targetX = entersGear ? lane : handX;
        targetY = entersGear ? handY : 0;
      }
      wake();
    },
    up: () => {
      isHeld = false;
      if (Math.abs(targetY) > 2.6) {
        targetY = GEAR_Y * Math.sign(targetY);
        targetX = nearestLane(targetX);
        chosenGear = gearAt(targetX, targetY);
      } else {
        targetX = targetY = 0;
        chosenGear = 0;
      }
      wake();
    },
    step: (dt) => {
      if (route.length) {
        [targetX, targetY] = route[0];
        if (Math.hypot(x - targetX, y - targetY) < 0.5) route.shift();
      }
      const before = Math.abs(y);
      [x, speedX] = springStep(x, speedX, targetX, 1500, 70, dt);
      [y, speedY] = springStep(y, speedY, targetY, 1500, 70, dt);
      if (before < IN_GEAR && Math.abs(y) >= IN_GEAR) {
        click(0.72);
        vibrate(16);
      } else if (before > 3 && Math.abs(y) <= 3) {
        click(0.9, 0.4);
      }
      const gear = Math.abs(y) > IN_GEAR ? gearAt(x, y) : 0;
      if (gear !== spokenGear && (gear || (!route.length && !isHeld))) {
        spokenGear = gear;
        say(GEARS[gear]);
      }
      lever.quaternion.copy(turn.setFromUnitVectors(up, direction.set(x, y, LEVER_LENGTH).normalize()));
      const isMoving =
        route.length > 0 || Math.hypot(x - targetX, y - targetY) > 0.01 || Math.hypot(speedX, speedY) > 0.05;
      if (!isMoving) {
        [x, y] = [targetX, targetY];
        speedX = speedY = 0;
      }
      return isMoving;
    },
  };
}
