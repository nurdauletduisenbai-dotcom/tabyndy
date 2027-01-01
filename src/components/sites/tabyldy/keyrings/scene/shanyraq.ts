import {
  CurvePath,
  Group,
  LineCurve3,
  QuadraticBezierCurve3,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { keyRing, type KeyringModel, partNamed, solid, stand, type Workshop } from "./model";
import { springStep } from "./spring";

const MAX_SPIN = 34;
/** Angles the rings come to rest at, once every half turn. */
const REST_MIDDLE = 0.32;
const REST_INNER = -0.5;

const limitSpin = (speed: number) => Math.max(-MAX_SPIN, Math.min(MAX_SPIN, speed));
const nearestRest = (angle: number, rest: number) => rest + Math.round((angle - rest) / Math.PI) * Math.PI;

/** A bent steel rod with a hook, on a stand. */
function hanger({ materials }: Workshop) {
  const at = (x: number, z: number) => new Vector3(x, 0, z);
  const rod = new CurvePath<Vector3>();
  rod.add(new LineCurve3(at(-34, 1), at(-34, 77)));
  rod.add(new QuadraticBezierCurve3(at(-34, 77), at(-34, 84), at(-27, 84)));
  rod.add(new LineCurve3(at(-27, 84), at(7, 84)));
  const tip = solid(new SphereGeometry(1.9, 24, 16), materials.steel);
  tip.position.set(7, 0, 84);
  const base = stand(92, 34, 3, 17);
  base.position.set(-2, 0, 3);
  const group = new Group();
  group.add(solid(new TubeGeometry(rod, 160, 1.1, 14), materials.steel), tip, base);
  return group;
}

/** Two rings with the shanyraq inside: a flick spins them, and they slowly come to rest. */
export function shanyraq(workshop: Workshop): KeyringModel {
  const { materials, click, wake } = workshop;
  const part = (name: string) => solid(partNamed(workshop, "shanyraq", name), materials.b);
  const inner = new Group();
  const middle = new Group();
  const outer = new Group();
  const pendulum = new Group();
  const group = new Group();
  inner.add(part("in"));
  middle.add(part("mid"), inner);
  outer.add(part("o"), middle, keyRing(workshop, [0, 25.9, 0], [0, 0, 1], [0, 1, 0]));
  outer.position.y = -47.9;
  pendulum.add(outer);
  pendulum.rotation.x = Math.PI / 2;
  pendulum.position.z = 84;
  group.add(pendulum, hanger(workshop));

  let middleAngle = REST_MIDDLE;
  let innerAngle = REST_INNER;
  let middleSpin = 0;
  let innerSpin = 0;
  let swing = 0;
  let swingSpeed = 0;
  let isHeld = false;

  return {
    group,
    center: [-4, 0, 47],
    radius: 47,
    yaw: 0.36,
    pitch: 0.16,
    floor: 0,
    shadow: [0, 0, 20, 7],
    keepsDrag: true,
    cursor: "grab",
    update: () => {},
    act: () => {
      middleSpin += 15;
      innerSpin += 21;
      click(1.7, 0.25);
      wake();
    },
    intro: () => {
      middleSpin += 7;
      innerSpin += 10;
      wake();
    },
    down: () => {
      isHeld = true;
      return true;
    },
    move: (dx, dy) => {
      innerSpin = limitSpin(innerSpin + 0.32 * dx);
      middleSpin = limitSpin(middleSpin + 0.32 * dy + 0.17 * dx);
      swingSpeed += 0.006 * dx;
      wake();
    },
    up: () => {
      isHeld = false;
    },
    step: (dt) => {
      const slowdown = Math.exp(-dt * (isHeld ? 1.6 : 0.62));
      middleSpin *= slowdown;
      innerSpin *= slowdown;
      const settling = 1 - Math.min(1, (Math.abs(middleSpin) + Math.abs(innerSpin)) / 3);
      if (settling > 0) {
        middleSpin += ((nearestRest(middleAngle, REST_MIDDLE) - middleAngle) * 9 - 3.2 * middleSpin) * settling * dt;
        innerSpin += ((nearestRest(innerAngle, REST_INNER) - innerAngle) * 9 - 3.2 * innerSpin) * settling * dt;
      }
      middleAngle += middleSpin * dt;
      innerAngle += innerSpin * dt;
      [swing, swingSpeed] = springStep(swing, swingSpeed, 0, 46, 1.9, dt);
      middle.rotation.x = middleAngle;
      inner.rotation.y = innerAngle;
      pendulum.rotation.set(Math.PI / 2, 0, swing, "ZXY");
      return (
        Math.abs(middleSpin) + Math.abs(innerSpin) + Math.abs(swingSpeed) > 0.012 || Math.abs(swing) > 0.002
      );
    },
  };
}
