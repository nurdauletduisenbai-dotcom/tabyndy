import * as THREE from "three";
import { slabGeometry, surfaceGeometry, wallGeometry } from "./mountain-geometry";
import {
  contactShadowTexture,
  ENGRAVING_MARGIN,
  engravingHeight,
  engravingTexture,
  graniteTexture,
  measureLine,
  speckTexture,
  surfaceTexture,
} from "./mountain-textures";
import type { Height, Stone } from "./pick";
import { BIG_SCALE, type Fit, fitToBlock, type Relief } from "./relief";
import { room } from "./room";
import { SIDE } from "./terrain";

const SLAB_HEIGHT = 20;
const SLAB_SIDE = 150;
const BIG_SLAB_SIDE = 220;
const SLAB_ROUGHNESS: Record<Stone, number> = { grey: 0.62, black: 0.55 };
/** Share of a size change made in one frame. */
const RESIZE_STEP = 0.04;
const FIRST_ANGLE = -1.04;
const REST_ANGLE = -0.49;
const FRAME_MS = 1000 / 60;

export interface MountainScene {
  /** A new mountain or new engraved lines. */
  show: (relief: Relief, lines: [string, string]) => void;
  resize: (height: Height) => void;
  setStone: (stone: Stone) => void;
  /** Moves closer to the table, or back to the whole room. */
  zoom: (near: boolean) => void;
  turn: (radians: number) => void;
  /** The room with the model as it is now, signed with the name of the mountain. */
  snapshot: (label: string) => Promise<Blob | null>;
  dispose: () => void;
}

interface SceneOptions {
  height: Height;
  stone: Stone;
  /** No easing or inertia, for people who prefer reduced motion. */
  still: boolean;
  onTurn: () => void;
}

function roomReflections(renderer: THREE.WebGLRenderer) {
  const boxes = new THREE.Scene();
  for (const { color, brightness, size, position } of room.reflections) {
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(...size),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(brightness),
        side: THREE.DoubleSide,
      }),
    );
    box.position.set(...position);
    boxes.add(box);
  }
  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(boxes, 0.06);
  generator.dispose();
  disposeMeshes(boxes);
  return target;
}

function disposeMeshes(root: THREE.Object3D) {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const mesh = object as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
    mesh.geometry.dispose();
    if ("map" in mesh.material && mesh.material.map instanceof THREE.Texture) mesh.material.map.dispose();
    mesh.material.dispose();
  });
}

function flatShadow(size: number, solid: number, fade: number, opacity: number) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({
      map: contactShadowTexture(solid, fade),
      color: "#1a0a03",
      transparent: true,
      depthWrite: false,
      opacity,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

const SNAPSHOT_SIZE = 1440;

/** A dark label in the lower left corner of the picture. */
function signPicture(context: CanvasRenderingContext2D, text: string) {
  context.font = `500 30px ${getComputedStyle(document.body).fontFamily}`;
  const width = Math.min(context.measureText(text).width + 56, SNAPSHOT_SIZE - 64);
  context.fillStyle = "rgba(18, 47, 51, 0.72)";
  context.beginPath();
  context.roundRect(32, SNAPSHOT_SIZE - 100, width, 68, 34);
  context.fill();
  context.fillStyle = "#eff4f5";
  context.fillText(text, 60, SNAPSHOT_SIZE - 56, SNAPSHOT_SIZE - 120);
}

const smooth = (value: number) => value * value * (3 - 2 * value);

/** Puts a turnable stone mountain into the photo of the room inside `stage`. */
export function createMountainScene(stage: HTMLElement, options: SceneOptions): MountainScene {
  const { still, onTurn } = options;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.touchAction = "pan-y";
  stage.append(canvas);

  const scene = new THREE.Scene();
  const reflections = roomReflections(renderer);
  scene.environment = reflections.texture;
  scene.environmentIntensity = room.ambient;

  const camera = new THREE.PerspectiveCamera(30, 1, 100, 4000);
  camera.position.set(0, room.eyeHeight, 0);
  camera.rotation.x = THREE.MathUtils.degToRad(-room.pitch);

  const spot = new THREE.Vector3(room.spot.x, 0, room.spot.z);
  const sun = new THREE.DirectionalLight(room.sun.color, room.sun.intensity);
  sun.position.copy(spot).addScaledVector(new THREE.Vector3(...room.sun.direction), 700);
  sun.target.position.copy(spot);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -190, right: 190, top: 200, bottom: -90, near: 300, far: 1200 });
  sun.shadow.radius = room.sun.softness;
  sun.shadow.blurSamples = 8;
  sun.shadow.bias = -6e-4;
  sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target);

  const table = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 700),
    new THREE.ShadowMaterial({ color: room.shadow.color, opacity: room.shadow.cast }),
  );
  table.rotation.x = -Math.PI / 2;
  table.position.copy(spot);
  table.receiveShadow = true;
  scene.add(table);

  const model = new THREE.Group();
  model.position.copy(spot);
  model.visible = false;
  scene.add(model);

  const slab = new THREE.Mesh(
    slabGeometry(SLAB_SIDE),
    new THREE.MeshPhysicalMaterial({ specularIntensity: 0.35 }),
  );
  slab.castShadow = slab.receiveShadow = true;
  const underSlab = flatShadow(218, 38, 15, room.shadow.contact);
  underSlab.position.y = 0.3;
  const underMountain = flatShadow(SIDE + 16, 56, 7, 0.45);
  underMountain.position.y = SLAB_HEIGHT + 0.15;
  model.add(underSlab, slab, underMountain);

  const stone = { roughness: 0.74, vertexColors: true };
  const mountain = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial(stone));
  const walls = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial(stone));
  const wallSpecks = new THREE.Mesh(
    walls.geometry,
    new THREE.MeshBasicMaterial({
      map: speckTexture(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  wallSpecks.frustumCulled = false;
  walls.add(wallSpecks);
  for (const mesh of [mountain, walls]) {
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
  }
  const printed = new THREE.Group();
  printed.position.y = SLAB_HEIGHT;
  printed.add(mountain, walls);
  model.add(printed);

  let angle = still ? REST_ANGLE : FIRST_ANGLE;
  let targetAngle: number | null = still ? null : REST_ANGLE;
  let speed = 0;
  let closeness = 0;
  let targetCloseness = 0;
  let height = options.height;
  /** 0 for the low mountain, 1 for the tall one; the same for the small and the large size. */
  let tallness = height === "normal" ? 0 : 1;
  let bigness = height === "big" ? 1 : 0;
  let shown: { relief: Relief; fit: Fit; big: boolean; stretch: number } | null = null;
  let dragX: number | null = null;
  let frame = 0;
  let lastFrame = 0;
  let disposed = false;

  /** Crops the photo and the 3D view in exactly the same way. */
  const frameView = (width: number, height: number) => {
    const { ratio, focal } = room;
    const big = smooth(bigness);
    const near = Math.min(1, 1.1 * closeness);
    const zoom = 1 + (0.95 - 0.61 * big) * closeness;
    const fullWidth = Math.max(width, height * ratio) * zoom;
    const fullHeight = fullWidth / ratio;
    const middle = width / height < 1.4 ? 0.487 : 0.5;
    const centerX = middle + (0.604 - middle) * near;
    const centerY = 0.5 + (0.1 - 0.05 * big) * near;
    const left = THREE.MathUtils.clamp(fullWidth * centerX - width / 2, 0, fullWidth - width);
    const top = THREE.MathUtils.clamp(fullHeight * centerY - height / 2, 0, fullHeight - height);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(1 / ratio / 2 / focal));
    camera.aspect = ratio;
    camera.setViewOffset(fullWidth, fullHeight, left, top, width, height);
    return { zoom, centerX, centerY, fullWidth, left, top };
  };

  /** Gives the model its size of the moment: heights and widths change smoothly. */
  const applySize = () => {
    if (!shown) return;
    const { relief, fit } = shown;
    const between = ({ normal, tall }: { normal: number; tall: number }) =>
      normal + (tall - normal) * smooth(tallness);
    const big = smooth(bigness);
    const scale = 1 + (BIG_SCALE - 1) * big;
    const side = SLAB_SIDE + (BIG_SLAB_SIDE - SLAB_SIDE) * big;
    const stretch = between(fit.stretch);
    printed.scale.setScalar(scale);
    mountain.position.y = fit.base;
    mountain.scale.y = stretch / shown.stretch;
    walls.geometry.dispose();
    walls.geometry = wallGeometry(relief, {
      base: fit.base,
      stretch,
      textTop: between(fit.textTop) + ENGRAVING_MARGIN,
      textHeight: engravingHeight(fit.sizes),
    });
    wallSpecks.geometry = walls.geometry;
    slab.geometry.dispose();
    slab.geometry = slabGeometry(side);
    underSlab.scale.setScalar(side / SLAB_SIDE);
    underMountain.scale.setScalar(scale);
  };

  /** Builds the mountain at full detail for the chosen height. */
  const build = (relief: Relief, fit: Fit) => {
    const stretch = height === "normal" ? fit.stretch.normal : fit.stretch.tall;
    const big = height === "big";
    if (shown?.relief !== relief || shown.big !== big) {
      mountain.material.map?.dispose();
      mountain.material.map = surfaceTexture(relief, big ? BIG_SCALE : 1);
      mountain.material.needsUpdate = true;
    }
    if (shown?.relief !== relief || shown.stretch !== stretch) {
      mountain.geometry.dispose();
      mountain.geometry = surfaceGeometry(relief, stretch);
    }
    shown = { relief, fit, big, stretch };
    applySize();
  };

  const setStone = (stone: Stone) => {
    slab.material.map?.dispose();
    slab.material.map = graniteTexture(stone);
    slab.material.roughness = SLAB_ROUGHNESS[stone];
    slab.material.needsUpdate = true;
  };
  setStone(options.stone);

  const render = () => {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width * density) || canvas.height !== Math.round(height * density)) {
      renderer.setPixelRatio(density);
      renderer.setSize(width, height);
    }
    const { zoom, centerX, centerY } = frameView(width, height);
    stage.style.setProperty("--z", zoom.toFixed(4));
    stage.style.setProperty("--cx", centerX.toFixed(4));
    stage.style.setProperty("--cy", centerY.toFixed(4));
    model.rotation.y = angle;
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  };

  /** Moves everything that is still easing by one frame; true while there is more to do. */
  const advance = (frames: number) => {
    const ease = (value: number, target: number, share: number) =>
      Math.abs(target - value) < 0.002 ? target : value + (target - value) * (1 - (1 - share) ** frames);
    if (dragX === null) {
      if (targetAngle !== null) {
        angle = ease(angle, targetAngle, 0.06);
        if (angle === targetAngle) targetAngle = null;
      } else if (Math.abs(speed) > 4e-4) {
        angle += speed * frames;
        speed *= 0.9 ** frames;
      } else {
        speed = 0;
      }
    }
    closeness = still ? targetCloseness : ease(closeness, targetCloseness, 0.14);

    const step = still ? 1 : RESIZE_STEP * frames;
    const approach = (value: number, target: number) =>
      value + THREE.MathUtils.clamp(target - value, -step, step);
    const [targetTallness, targetBigness] = [height === "normal" ? 0 : 1, height === "big" ? 1 : 0];
    const isResizing = tallness !== targetTallness || bigness !== targetBigness;
    if (isResizing) {
      tallness = approach(tallness, targetTallness);
      bigness = approach(bigness, targetBigness);
      applySize();
    }
    const isTurning = dragX === null && (targetAngle !== null || speed !== 0);
    return isResizing || isTurning || closeness !== targetCloseness;
  };

  const tick = (now: number) => {
    frame = 0;
    if (disposed) return;
    const frames = lastFrame ? Math.min((now - lastFrame) / FRAME_MS, 3) : 1;
    const moving = advance(frames);
    lastFrame = moving ? now : 0;
    render();
    if (moving) requestRender();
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
    if (!step) return;
    angle += step;
    speed = still ? 0 : THREE.MathUtils.clamp(step, -0.035, 0.035);
    onTurn();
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
    show(relief, lines) {
      const fit = fitToBlock(relief.heights, [measureLine(lines[0], 0), measureLine(lines[1], 1)]);
      walls.material.map?.dispose();
      walls.material.map = engravingTexture(lines, fit.sizes);
      walls.material.needsUpdate = true;
      build(relief, fit);
      model.visible = true;
      render();
      requestRender();
    },
    resize(next) {
      height = next;
      if (shown) build(shown.relief, shown.fit);
      requestRender();
    },
    setStone(stone) {
      setStone(stone);
      requestRender();
    },
    zoom(near) {
      targetCloseness = near ? 1 : 0;
      requestRender();
    },
    turn(radians) {
      const target = (targetAngle ?? angle) + radians;
      if (still) angle = target;
      else targetAngle = target;
      requestRender();
    },
    async snapshot(label) {
      const photo = stage.querySelector<HTMLImageElement>("img[data-room]");
      const picture = document.createElement("canvas");
      picture.width = picture.height = SNAPSHOT_SIZE;
      const context = picture.getContext("2d");
      if (!photo || !context) return null;
      await photo.decode().catch(() => {});
      renderer.setPixelRatio(1);
      renderer.setSize(SNAPSHOT_SIZE, SNAPSHOT_SIZE, false);
      const { fullWidth, left, top } = frameView(SNAPSHOT_SIZE, SNAPSHOT_SIZE);
      model.rotation.y = angle;
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      const scale = photo.naturalWidth / fullWidth;
      const side = SNAPSHOT_SIZE * scale;
      context.drawImage(photo, left * scale, top * scale, side, side, 0, 0, SNAPSHOT_SIZE, SNAPSHOT_SIZE);
      context.drawImage(canvas, 0, 0);
      signPicture(context, `Magic Puzzle · ${label}`);
      render();
      return new Promise((resolve) => picture.toBlob(resolve, "image/jpeg", 0.92));
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      disposeMeshes(scene);
      reflections.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
