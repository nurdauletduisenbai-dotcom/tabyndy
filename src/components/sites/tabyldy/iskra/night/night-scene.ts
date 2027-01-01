import * as THREE from "three";
import type { Relief } from "../../gora/relief";
import { CELL, clamp, GRID } from "../../gora/terrain";
import { type BakedGround, createBaker } from "./bake";
import { createLandscape, createUniforms } from "./landscape";
import { createParticles, galaxyPole } from "./particles";
import { findLandmarks, type Landmarks } from "./viewpoint";

/** Where the camera stands. Distances are in model millimetres, angles in radians. */
export interface Shot {
  distance: number;
  /** Angle above the horizon. */
  elevation: number;
  targetHeight: number;
  /** 0 looks at the middle of the climb, 1 at the summit. */
  atSummit: number;
  turn: number;
  /** Size of the picture. */
  scale: number;
  /** Where the target stands on the screen, as a share of the free height. */
  anchor: number;
  /** Pixels covered by the panel. */
  right: number;
  bottom: number;
}

export interface Mountain {
  relief: Relief;
  /** Height of the block under it and the vertical scale, as in the printed model. */
  base: number;
  stretch: number;
}

export interface NightScene {
  show: (mountain: Mountain) => void;
  look: (shot: Shot, ms: number) => void;
  /** 0 keeps the mountain under the clouds, 1 shows all of it. */
  rise: (share: number, ms: number) => void;
  shake: (strength: number) => void;
  /** Three fireworks behind the mountain. */
  celebrate: () => void;
  turn: (radians: number) => void;
  dispose: () => void;
}

/** The frame of a portrait photo that the camera was matched to. */
const FRAME = { ratio: 0.75, focal: 1.892 };
const FIELD_OF_VIEW = THREE.MathUtils.radToDeg(2 * Math.atan(1 / FRAME.ratio / 2 / FRAME.focal));
/** Real mountains look lower than we remember them. */
const EXAGGERATION = 1.22;
const SLAB_HEIGHT = 20;
/** The clouds lie this much below the start of the climb. */
const SEA_BELOW_FOOT = 5;
const HIDE_S = 0.32;
const APPEAR_S = 1.15;
const SHAKE_S = 0.75;
const FRAME_MS = 1000 / 60;
const SLOW_FRAME_MS = 21;

const mix = (from: number, to: number, share: number) => from + (to - from) * share;
const smooth = (share: number) => share * share * (3 - 2 * share);
const easeInOut = (share: number) => (share < 0.5 ? 4 * share ** 3 : 1 - (2 - 2 * share) ** 3 / 2);
/** Goes a little past the end and comes back. */
const springOut = (share: number) => 1 + 2.2 * (share - 1) ** 3 + 1.2 * (share - 1) ** 2;

function blendShots(from: Shot, to: Shot, share: number): Shot {
  const between = (key: keyof Shot) => mix(from[key], to[key], share);
  return {
    // Even steps in distance would feel faster and faster near the mountain.
    distance: from.distance * (to.distance / from.distance) ** share,
    elevation: between("elevation"),
    targetHeight: between("targetHeight"),
    atSummit: between("atSummit"),
    turn: between("turn"),
    scale: between("scale"),
    anchor: between("anchor"),
    right: between("right"),
    bottom: between("bottom"),
  };
}

/** Rock starts to show where the slopes of this very mountain are among the steepest. */
function rockLimits(heights: Float32Array): [number, number] {
  const slopes: number[] = [];
  for (let r = 4; r < GRID - 4; r += 5) {
    for (let c = 4; c < GRID - 4; c += 5) {
      const at = r * GRID + c;
      const across = heights[at + 2] - heights[at - 2];
      const down = heights[at + 2 * GRID] - heights[at - 2 * GRID];
      slopes.push(Math.hypot(across, down) / (4 * CELL));
    }
  }
  slopes.sort((a, b) => a - b);
  const steep = clamp(slopes[Math.floor(0.84 * slopes.length)], 0.7, 1.15);
  return [steep, steep + 0.34];
}

/** A moonlit mountain above a sea of clouds. */
export function createNightScene(
  stage: HTMLElement,
  { still, shot: firstShot }: { still: boolean; shot: Shot },
): NightScene {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  stage.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW, FRAME.ratio, 9, 4000);
  const uniforms = createUniforms();
  const landscape = createLandscape(uniforms);
  const particles = createParticles();
  scene.add(landscape.group, particles.group);

  const baker = createBaker(renderer);
  const clouds = baker.clouds();
  uniforms.tClouds.value = clouds.texture;
  let ground: BakedGround | null = null;
  let ridges: BakedGround | null = null;
  let marks: Landmarks | null = null;
  let mountain: Mountain | null = null;
  let waiting: Mountain | null = null;

  let shot = firstShot;
  let fromShot = shot;
  let toShot = shot;
  let shotStart = 0;
  let shotMs = 0;

  /** Shown share of the mountain, set by `rise`. */
  let raised = 0;
  let raisedFrom = 0;
  let raisedTo = 0;
  let raiseStart = 0;
  let raiseMs = 0;
  /** Changing mountains: the old one sinks, the new one comes up. */
  let presence = still ? 1 : 0;

  let angle = shot.turn;
  let targetAngle: number | null = null;
  let speed = 0;
  let dragX: number | null = null;
  let shaking = 0;
  let time = 0;
  let density = 2;
  let averageFrame = 16;
  let slowFrames = 0;
  let frame = 0;
  let lastFrame = 0;
  let disposed = false;

  const target = new THREE.Vector3();
  const summit = new THREE.Vector3();
  const upwards = new THREE.Vector3(0, 1, 0);
  const toModel = new THREE.Matrix4();

  const place = (next: Mountain) => {
    mountain = next;
    const heights = next.relief.natural;
    const stretch = next.stretch * EXAGGERATION;
    marks = findLandmarks(next.relief, stretch);
    const { face, foot } = marks;
    const moonAngle = face + 1.42;
    const moon = uniforms.uMoon.value;
    moon.set(-0.87 * Math.sin(moonAngle), 0.5, 0.87 * Math.cos(moonAngle)).normalize();
    uniforms.uGalaxy.value.copy(galaxyPole(face));

    ground?.dispose();
    ridges?.dispose();
    ground = baker.ground({
      map: heights,
      moon,
      stretch,
      rock: rockLimits(heights),
      seaHeight: foot.height - 2,
    });
    ridges = baker.ground({ map: null, moon, stretch: 1, rock: [0.62, 1.05], seaHeight: 0 });
    uniforms.tHeights.value = ground.heights;
    uniforms.tLight.value = ground.light;
    uniforms.tSlope.value = ground.slope;
    uniforms.tFarSlope.value = ridges.slope;
    landscape.far.tHeights.value = ridges.heights;
    landscape.far.tLight.value = ridges.light;
    landscape.far.tSlope.value = ridges.slope;

    uniforms.uGround.value = SLAB_HEIGHT + next.base;
    uniforms.uSea.value = uniforms.uGround.value + foot.height * stretch - SEA_BELOW_FOOT;
    landscape.far.uGround.value = uniforms.uSea.value;
  };

  const aimCamera = (width: number, height: number, rotation: number) => {
    if (!marks) return;
    const freeWidth = Math.max(width - shot.right, 1);
    const freeHeight = Math.max(height - shot.bottom, 1);
    const frameWidth = Math.max(freeWidth, freeHeight * FRAME.ratio) * shot.scale;
    const frameHeight = frameWidth / FRAME.ratio;
    const jolt = shaking * shaking * 16;
    camera.near = clamp(0.03 * shot.distance, 0.03, 12);
    camera.setViewOffset(
      frameWidth,
      frameHeight,
      (frameWidth - freeWidth) / 2 + jolt * Math.sin(61 * time),
      frameHeight / 2 - freeHeight * shot.anchor + jolt * Math.sin(47 * time + 1),
      width,
      height,
    );
    target.set(marks.middle.x, SLAB_HEIGHT + shot.targetHeight, marks.middle.z);
    summit.set(
      marks.summit.x,
      uniforms.uGround.value + marks.summit.height * uniforms.uStretch.value - 8,
      marks.summit.z,
    );
    target.lerp(summit, shot.atSummit).applyAxisAngle(upwards, rotation);
    camera.position
      .set(0, Math.sin(shot.elevation), Math.cos(shot.elevation))
      .multiplyScalar(shot.distance)
      .add(target);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  };

  const render = () => {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height || !marks || !mountain) return;
    const ratio = Math.min(window.devicePixelRatio || 1, density);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height);
    }

    const grown = 0.004 + 0.996 * raised * Math.min(2 * presence, 1);
    uniforms.uGrown.value = grown;
    uniforms.uStretch.value = mountain.stretch * EXAGGERATION * grown;
    uniforms.uTime.value = time;
    uniforms.uDistance.value = shot.distance;

    const sway = still ? 0 : 0.13 * Math.sin(0.45 * time);
    const rotation = angle + sway + marks.face - 0.75;
    aimCamera(width, height, rotation);

    // The landscape is lit and looked at in its own coordinates.
    landscape.group.rotation.y = rotation;
    landscape.group.updateMatrixWorld();
    toModel.copy(landscape.group.matrixWorld).invert();
    uniforms.uEye.value.copy(camera.position).applyMatrix4(toModel);
    uniforms.uUnproject.value
      .copy(toModel)
      .multiply(camera.matrixWorld)
      .multiply(camera.projectionMatrixInverse);
    particles.flashes.forEach(({ position, color, strength }, i) => {
      uniforms.uFlashAt.value[i].copy(position).applyMatrix4(toModel);
      uniforms.uFlashColor.value[i].copy(color).multiplyScalar(strength);
    });
    renderer.render(scene, camera);
  };

  /** Fewer pixels on slow graphics cards: smooth motion matters more here than sharpness. */
  const watchSpeed = (ms: number) => {
    if (ms > 200) return;
    averageFrame += (ms - averageFrame) * 0.06;
    slowFrames = averageFrame > SLOW_FRAME_MS ? slowFrames + 1 : 0;
    if (slowFrames <= 24 || density <= 1) return;
    density = Math.max(density - 0.25, 1);
    averageFrame = 16;
    slowFrames = 0;
  };

  const progress = (start: number, ms: number, now: number) => (ms ? clamp((now - start) / ms, 0, 1) : 1);

  const tick = (now: number) => {
    frame = 0;
    if (disposed) return;
    const elapsed = lastFrame ? now - lastFrame : 0;
    if (lastFrame) watchSpeed(elapsed);
    lastFrame = now;
    const seconds = Math.min(elapsed / 1000, 0.05);
    const frames = Math.min(elapsed / FRAME_MS, 3);
    if (!still) time += seconds;

    if (waiting) {
      presence = mountain && !still ? Math.max(presence - seconds / HIDE_S, 0) : 0;
      if (presence === 0) {
        place(waiting);
        waiting = null;
      }
    } else {
      presence = still ? 1 : Math.min(presence + seconds / APPEAR_S, 1);
    }
    if (still && !waiting) presence = 1;

    const rising = progress(raiseStart, raiseMs, now);
    const isShortRise = raisedTo > raisedFrom && raiseMs < 1500;
    raised = rising === 1 ? raisedTo : mix(raisedFrom, raisedTo, (isShortRise ? springOut : smooth)(rising));

    const flying = progress(shotStart, shotMs, now);
    shot = flying === 1 ? toShot : blendShots(fromShot, toShot, easeInOut(flying));
    shaking = Math.max(shaking - seconds / SHAKE_S, 0);

    if (dragX === null) {
      if (targetAngle !== null) {
        angle = still ? targetAngle : mix(angle, targetAngle, 1 - 0.94 ** frames);
        if (Math.abs(angle - targetAngle) < 0.002) targetAngle = null;
      } else {
        angle += speed * frames;
        speed = Math.abs(speed) > 4e-4 ? speed * 0.9 ** frames : 0;
      }
    }

    particles.step(seconds, time, canvas.height, angle - 0.75);
    render();
    if (!still || dragX !== null) requestRender();
  };

  const requestRender = () => {
    if (!frame && !disposed) frame = requestAnimationFrame(tick);
  };

  const onPointerDown = (event: PointerEvent) => {
    dragX = event.clientX;
    speed = 0;
    targetAngle = null;
    canvas.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent) => {
    if (dragX === null) return;
    const step = ((event.clientX - dragX) * 4) / Math.max(stage.clientWidth, 380);
    dragX = event.clientX;
    angle += step;
    speed = still ? 0 : clamp(step, -0.035, 0.035);
    requestRender();
  };
  const onPointerEnd = () => {
    dragX = null;
    requestRender();
  };
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerEnd);
  canvas.addEventListener("pointercancel", onPointerEnd);
  canvas.addEventListener("webglcontextrestored", requestRender);
  const resize = new ResizeObserver(requestRender);
  resize.observe(stage);

  return {
    show(next) {
      waiting = next;
      requestRender();
    },
    look(next, ms) {
      fromShot = shot;
      toShot = next;
      shotStart = performance.now();
      shotMs = still ? 0 : ms;
      targetAngle = next.turn;
      requestRender();
    },
    rise(share, ms) {
      raisedFrom = raised;
      raisedTo = share;
      raiseStart = performance.now();
      raiseMs = still ? 0 : ms;
      requestRender();
    },
    shake(strength) {
      if (!still) shaking = Math.max(shaking, strength);
    },
    celebrate() {
      if (!still) particles.burst(stage.clientWidth / Math.max(stage.clientHeight, 1));
    },
    turn(radians) {
      targetAngle = (targetAngle ?? angle) + radians;
      requestRender();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      landscape.dispose();
      particles.dispose();
      ground?.dispose();
      ridges?.dispose();
      clouds.dispose();
      baker.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
