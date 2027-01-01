import { Group, type Mesh, type Object3D, Plane, Vector3 } from "three";
import { letteringGeometry } from "./lettering";
import { keyRing, type KeyringModel, partsOf, solid, stand, type Workshop } from "./model";
import { springStep, vibrate } from "./spring";

/** Hinges of the body, from the head to the tail. */
const PIVOTS: [x: number, y: number][] = [
  [53.6, 58.4],
  [47.2, 28],
  [36, 18.8],
  [19.1, 18.8],
];
const MAX_BEND = (18 * Math.PI) / 180;
const POSE = [0, 0.1, 0.13, 0.12];
const TAG_HOLE = [24.5, -13, 1.5];
const TAG_TEXT = [37.6, -13, 3];
const SWING_SECONDS = 1.15;

/** The first hinge bends all the way, the rest a little less. */
const maxBend = (joint: number) => (joint ? MAX_BEND : 0.6 * MAX_BEND);
const limit = (value: number, max: number) => Math.max(-max, Math.min(max, value));

/** The goat bends at four hinges, wherever it is pulled; a tag with a name hangs next to it. */
export function goat(workshop: Workshop): KeyringModel {
  const { materials, font, click, wake } = workshop;
  const group = new Group();
  const joints = PIVOTS.map(() => new Group());
  joints.forEach((joint, index) => {
    const [x, y] = PIVOTS[index];
    const [parentX, parentY] = index ? PIVOTS[index - 1] : [0, 0];
    joint.position.set(x - parentX, y - parentY, 0);
    (index ? joints[index - 1] : group).add(joint);
    for (const { name, role, geometry } of partsOf(workshop, "koza")) {
      if (!name.startsWith(`z${index}_`)) continue;
      const mesh = solid(geometry, materials[role]);
      mesh.position.set(-x, -y, 0);
      joint.add(mesh);
    }
  });

  const [ringX, ringY] = PIVOTS[0];
  const base = stand(80, 60, 9, 16);
  base.position.set(34, 22, 0);
  const tag = new Group();
  const tagBody = solid(partsOf(workshop, "birka")[0].geometry, materials.a);
  tagBody.position.set(-TAG_HOLE[0], -TAG_HOLE[1], -TAG_HOLE[2]);
  tag.add(tagBody);
  tag.position.set(ringX + 19.588, ringY + 0.6, -4.7);
  tag.rotation.set(0, 0.11, -0.86, "ZYX");
  group.add(base, keyRing(workshop, [ringX, ringY, 4], [0, 0, 1], [1, 0.04, 0]), tag);

  const bends = [...POSE];
  const speeds = POSE.map(() => 0);
  const targets = [...POSE];
  let shownText = "";
  let name: Mesh | null = null;
  let heldJoint = -1;
  let swingLeft = 0;
  const grip = new Vector3();
  const hand = new Vector3();
  const gripNow = new Vector3();
  const hinge = new Vector3();
  const table = new Plane(new Vector3(0, 1, 0), -5);

  const pose = (angles: number[]) => {
    joints.forEach((joint, index) => (joint.rotation.z = angles[index]));
    group.updateMatrixWorld(true);
  };

  /** Bends the hinges from the held one up to the head until the grip point is under the hand. */
  const reachForHand = () => {
    pose(targets);
    for (let round = 0; round < 6; round++) {
      for (let joint = heldJoint; joint >= 0; joint--) {
        joints[heldJoint].localToWorld(gripNow.copy(grip));
        joints[joint].getWorldPosition(hinge);
        const difference =
          Math.atan2(hinge.z - hand.z, hand.x - hinge.x) - Math.atan2(hinge.z - gripNow.z, gripNow.x - hinge.x);
        const turn = Math.atan2(Math.sin(difference), Math.cos(difference));
        targets[joint] = limit(targets[joint] + 0.7 * turn, maxBend(joint));
        pose(targets);
      }
    }
    pose(bends);
  };

  return {
    group,
    center: [43, 29, 0],
    radius: 51,
    yaw: 0,
    pitch: 0.98,
    floor: -9,
    shadow: [34, 22, 52, 40],
    keepsDrag: true,
    blocksScroll: true,
    cursor: "grab",
    update: ({ text }) => {
      if (text === shownText) return;
      shownText = text;
      name?.geometry.dispose();
      name?.removeFromParent();
      name = null;
      if (!text.trim()) return;
      name = solid(
        letteringGeometry(font, { text: text.trim(), size: 6.4, depth: 0.6, maxWidth: 19 }),
        materials.b,
      );
      name.position.set(TAG_TEXT[0] - TAG_HOLE[0], TAG_TEXT[1] - TAG_HOLE[1], TAG_TEXT[2] - TAG_HOLE[2]);
      tag.add(name);
    },
    act: () => {
      swingLeft = SWING_SECONDS;
      click(1.5, 0.3);
      wake();
    },
    intro: () => {
      swingLeft = 0.8;
      wake();
    },
    down: (ray) => {
      const [hit] = ray.intersectObject(joints[0], true);
      if (!hit) return false;
      heldJoint = 0;
      for (let object: Object3D | null = hit.object; object; object = object.parent) {
        const joint = joints.findIndex((item) => item === object);
        if (joint < 0) continue;
        heldJoint = joint;
        break;
      }
      swingLeft = 0;
      joints[heldJoint].worldToLocal(grip.copy(hit.point));
      table.constant = -hit.point.y;
      return true;
    },
    move: (_dx, _dy, { ray }) => {
      if (heldJoint < 0 || !ray.intersectPlane(table, hand)) return;
      reachForHand();
      wake();
    },
    up: () => {
      heldJoint = -1;
    },
    step: (dt) => {
      let isMoving = swingLeft > 0;
      if (swingLeft) {
        swingLeft = Math.max(0, swingLeft - dt);
        const strength = Math.min(1, 2.4 * swingLeft);
        POSE.forEach((rest, joint) => {
          targets[joint] = swingLeft
            ? rest * (1 - 0.6 * strength) +
              Math.sin(13 * swingLeft + 0.95 * joint) * maxBend(joint) * 0.82 * strength
            : rest;
        });
      }
      bends.forEach((before, joint) => {
        [bends[joint], speeds[joint]] = springStep(before, speeds[joint], targets[joint], 420, 26, dt);
        // The hinge knocks when it reaches its stop.
        const stop = 0.97 * maxBend(joint);
        if (Math.abs(before) < stop && Math.abs(bends[joint]) >= stop && Math.abs(speeds[joint]) > 0.5) {
          click(1.9, 0.22);
          vibrate(6);
        }
        if (Math.abs(bends[joint] - targets[joint]) > 8e-4 || Math.abs(speeds[joint]) > 0.004) isMoving = true;
      });
      joints.forEach((joint, index) => (joint.rotation.z = bends[index]));
      return isMoving;
    },
  };
}
