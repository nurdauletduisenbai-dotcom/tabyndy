import {
  BackSide,
  BoxGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  DoubleSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  type Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  ShadowMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
  VSMShadowMap,
  WebGLRenderer,
} from "three";
import type { KeyringId } from "../keyrings";
import { createClickSound } from "./click-sound";
import { clicker } from "./clicker";
import { gearbox } from "./gearbox";
import { goat } from "./goat";
import { loadFont } from "./lettering";
import { createMaterials } from "./materials";
import type { KeyringModel, KeyringState, Triple, Workshop } from "./model";
import { loadParts } from "./parts-file";
import { mountain, yurt } from "./press-models";
import { shanyraq } from "./shanyraq";

const builders: Record<KeyringId, (workshop: Workshop) => KeyringModel> = {
  yurta: yurt,
  shanyraq,
  gora: mountain,
  kliker: clicker,
  kpp: gearbox,
  koza: goat,
};

/** Model files needed besides the ring and the key. */
const files: Record<KeyringId, (state: KeyringState) => string[]> = {
  yurta: () => ["yurta"],
  shanyraq: () => ["shanyraq"],
  gora: ({ place }) => ["gora_korpus", `gora_${place}`],
  kliker: ({ text }) => {
    const { length } = text.trim();
    if (length === 3) return ["kliker"];
    return ["kliker", length < 3 ? "kliker2" : "kliker4"];
  },
  kpp: () => ["kpp"],
  koza: () => ["koza", "birka"],
};

const INK = "#14171a";
/** The springs are stiff, so they are calculated in steps no longer than this. */
const MAX_STEP = 0.004;
const INTRO_DELAY_MS = 750;
const MAX_PIXEL_RATIO = 2;
/** A drag this long sideways turns the camera instead of holding the key down. */
const LET_GO_PX = 12;

export interface KeyringScene {
  show: (id: KeyringId, state: KeyringState) => Promise<void>;
  update: (state: KeyringState) => void;
  act: () => void;
  mute: (muted: boolean) => void;
  /** A picture of the model as set up now, signed with the product name. */
  snapshot: (label: string) => Promise<Blob | null>;
  dispose: () => void;
}

interface SceneOptions {
  /** No easing or turning by itself, for people who prefer reduced motion. */
  still: boolean;
  onUse: () => void;
  onSay: (text: string) => void;
}

/** Light panels around the model; they show up as reflections on the plastic and the steel. */
const panels: { color: string; brightness: number; size: Triple; position: Triple }[] = [
  { color: "#ffffff", brightness: 7.5, size: [8, 7, 0.1], position: [-9, 9, 5] },
  { color: "#ffffff", brightness: 3.4, size: [2.2, 9, 0.1], position: [11, 4, -3] },
  { color: "#ffffff", brightness: 1.6, size: [10, 3, 0.1], position: [2, 5, 13] },
  { color: "#e7e9eb", brightness: 0.9, size: [26, 26, 0.1], position: [0, -6, 0] },
];

const isMesh = (object: Object3D): object is Mesh => object instanceof Mesh;

function studioReflections(renderer: WebGLRenderer) {
  const studio = new Scene();
  studio.add(
    new Mesh(new SphereGeometry(20, 32, 16), new MeshBasicMaterial({ color: "#8d9298", side: BackSide })),
  );
  for (const { color, brightness, size, position } of panels) {
    const panel = new Mesh(
      new BoxGeometry(...size),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(brightness), side: DoubleSide }),
    );
    panel.position.set(...position);
    panel.lookAt(0, 0, 0);
    studio.add(panel);
  }
  const generator = new PMREMGenerator(renderer);
  const target = generator.fromScene(studio, 0.035);
  generator.dispose();
  studio.traverse((object) => {
    if (!isMesh(object)) return;
    object.geometry.dispose();
    (object.material as MeshBasicMaterial).dispose();
  });
  return target;
}

/** A round soft spot that darkens the ground right under the model. */
function softSpot() {
  const SIZE = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext("2d")!;
  const image = context.createImageData(SIZE, SIZE);
  const middle = (SIZE - 1) / 2;
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const distance = Math.hypot(x - middle, y - middle) / middle;
      image.data[(SIZE * y + x) * 4 + 3] = 255 * (1 - MathUtils.smoothstep(distance, 0.35, 1)) ** 1.6;
    }
  }
  context.putImageData(image, 0, 0);
  return new CanvasTexture(canvas);
}

/** A live model of a keyring that can be turned, pressed and pulled. */
export function createKeyringScene(container: HTMLElement, { still, onUse, onSay }: SceneOptions): KeyringScene {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = VSMShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.touchAction = "pan-y";
  container.append(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(22, 1, 20, 1200);
  /** Models are drawn with z up, the way they lie on the printer. */
  const table = new Group();
  table.rotation.x = -Math.PI / 2;
  scene.add(table);
  const reflections = studioReflections(renderer);
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.62;

  const sun = new DirectionalLight("#fffaf3", 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.blurSamples = 16;
  sun.shadow.bias = -8e-4;
  sun.shadow.normalBias = 0.25;
  scene.add(sun, sun.target);

  const ground = new Mesh(new PlaneGeometry(900, 900), new ShadowMaterial({ color: INK, opacity: 0.2 }));
  ground.receiveShadow = true;
  const spotTexture = softSpot();
  const spot = new Mesh(
    new PlaneGeometry(2, 2),
    new MeshBasicMaterial({ map: spotTexture, transparent: true, opacity: 0.34, depthWrite: false, color: INK }),
  );
  table.add(ground, spot);

  const materials = createMaterials();
  const sound = createClickSound();
  let model: KeyringModel | null = null;
  let modelId: KeyringId | null = null;
  /** Grows with every `show`, so that a slow download cannot replace a later choice. */
  let request = 0;
  let isDisposed = false;
  let isVisible = true;
  let frame = 0;
  let previousTime = 0;

  // The camera eases towards the targets; `appear` runs from 0 to 1 as it comes closer.
  let [yaw, yawTarget] = [0, 0];
  let [pitch, pitchTarget] = [0.4, 0.4];
  let turnSpeed = 0;
  let radius = 40;
  let appear = 1;
  const center = new Vector3();
  const centerTarget = new Vector3();

  const wake = () => {
    if (!frame && !isDisposed && isVisible) frame = requestAnimationFrame(tick);
  };

  const workshop: Omit<Workshop, "font"> = {
    materials,
    parts: {},
    click: sound.play,
    say: onSay,
    wake,
  };

  function placeCamera(width: number, height: number) {
    const aspect = width / height;
    const distance =
      (radius * (1 + (1 - appear) * 0.12)) / Math.tan((camera.fov * Math.PI) / 360) / Math.min(1, aspect);
    const focus = new Vector3(center.x, center.z, -center.y);
    camera.aspect = aspect;
    camera.position.set(
      focus.x + Math.sin(yaw) * Math.cos(pitch) * distance,
      focus.y + Math.sin(pitch) * distance,
      focus.z + Math.cos(yaw) * Math.cos(pitch) * distance,
    );
    camera.near = 0.4 * distance;
    camera.far = 2.4 * distance;
    camera.lookAt(focus);
    camera.updateProjectionMatrix();

    // The sun follows the camera a little, so the visible side is always lit.
    const sunAngle = 0.6 * yaw - 0.75;
    sun.target.position.copy(focus);
    sun.position
      .copy(focus)
      .add(new Vector3(0.62 * Math.sin(sunAngle), 0.95, 0.62 * Math.cos(sunAngle)).multiplyScalar(260));
    const reach = 1.7 * radius;
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 60, far: 460 });
    sun.shadow.camera.updateProjectionMatrix();
  }

  function render() {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height || !model) return;
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
    }
    placeCamera(width, height);
    renderer.render(scene, camera);
  }

  function tick(time: number) {
    frame = 0;
    if (isDisposed || !model) return;
    const dt = Math.min(0.05, previousTime ? (time - previousTime) / 1000 : 0.016);
    const steps = Math.max(1, Math.ceil(dt / MAX_STEP));
    let isMoving = false;
    for (let i = 0; i < steps; i++) isMoving = model.step(dt / steps) || isMoving;

    const ease = 1 - Math.exp(-9 * dt);
    const approach = (value: number, target: number, closeEnough: number) => {
      if (Math.abs(target - value) < closeEnough) return target;
      isMoving = true;
      return value + (target - value) * ease;
    };
    if (!drag && Math.abs(turnSpeed) > 0.02) {
      yawTarget += turnSpeed * dt;
      turnSpeed *= Math.exp(-4 * dt);
      isMoving = true;
    }
    yaw = approach(yaw, yawTarget, 8e-4);
    pitch = approach(pitch, pitchTarget, 8e-4);
    radius = approach(radius, model.radius, 0.02);
    appear = approach(appear, 1, 0.002);
    centerTarget.set(...model.center);
    if (center.distanceTo(centerTarget) > 0.02) {
      center.lerp(centerTarget, ease);
      isMoving = true;
    }
    render();
    previousTime = isMoving ? time : 0;
    if (isMoving) wake();
  }

  const ray = new Raycaster();
  const pointer = new Vector2();
  let drag: { x: number; y: number; startX: number; time: number; onModel: boolean } | null = null;

  const aim = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      1 - ((event.clientY - box.top) / box.height) * 2,
    );
    ray.setFromCamera(pointer, camera);
  };

  const onPointerDown = (event: PointerEvent) => {
    if (!model || event.button) return;
    aim(event);
    const onModel = model.down(ray);
    drag = { x: event.clientX, y: event.clientY, startX: event.clientX, time: event.timeStamp, onModel };
    turnSpeed = 0;
    yawTarget = yaw;
    if (onModel) onUse();
    canvas.setPointerCapture(event.pointerId);
    wake();
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!model) return;
    if (!drag) {
      if (event.pointerType !== "mouse") return;
      aim(event);
      const isOver = ray.intersectObject(model.group, true).length > 0;
      canvas.style.cursor = isOver ? model.cursor : "grab";
      return;
    }
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;
    if (drag.onModel && !model.keepsDrag && Math.abs(event.clientX - drag.startX) > LET_GO_PX) {
      model.up();
      drag.onModel = false;
    }
    if (drag.onModel) {
      aim(event);
      model.move(dx, dy, ray);
    } else {
      const perPixel = 5 / Math.max(container.clientWidth, 380);
      yaw -= dx * perPixel;
      yawTarget -= dx * perPixel;
      if (event.pointerType === "mouse") {
        pitchTarget = MathUtils.clamp(pitchTarget + dy * perPixel * 0.7, 0.06, 1.25);
      }
      const seconds = Math.max(0.008, (event.timeStamp - drag.time) / 1000);
      turnSpeed = MathUtils.clamp((-dx * perPixel) / seconds, -3.2, 3.2);
      if (dx) onUse();
    }
    drag.time = event.timeStamp;
    wake();
  };

  const onPointerUp = () => {
    if (!drag) return;
    if (drag.onModel) model?.up();
    if (still) turnSpeed = 0;
    drag = null;
    wake();
  };

  const onTouchMove = (event: TouchEvent) => {
    if (drag?.onModel && model?.blocksScroll && event.cancelable) event.preventDefault();
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("webglcontextrestored", wake);
  canvas.addEventListener("touchmove", onTouchMove, { passive: false });
  const resizeObserver = new ResizeObserver(wake);
  resizeObserver.observe(container);
  const viewObserver = new IntersectionObserver((entries) => {
    isVisible = entries[entries.length - 1].isIntersecting;
    wake();
  });
  viewObserver.observe(container);

  const paint = ({ main, accent }: KeyringState) => {
    materials.a.color.set(main);
    materials.b.color.set(accent);
  };

  async function load(id: KeyringId, state: KeyringState) {
    const names = ["kolco", "klyuch", ...files[id](state)].filter((name) => !workshop.parts[name]);
    const [font, ...loaded] = await Promise.all([loadFont(), ...names.map(loadParts)]);
    names.forEach((name, index) => (workshop.parts[name] = loaded[index]));
    return font;
  }

  return {
    show: async (id, state) => {
      const own = ++request;
      const font = await load(id, state);
      if (isDisposed || own !== request) return;
      const isFirst = !modelId;
      if (model) table.remove(model.group);
      const next = builders[id]({ ...workshop, font });
      model = next;
      modelId = id;
      paint(state);
      next.update(state);
      next.step(0.001);
      table.add(next.group);
      const [x, y, halfWidth, halfDepth] = next.shadow;
      ground.position.z = next.floor;
      spot.position.set(x, y, next.floor + 0.12);
      spot.scale.set(1.5 * halfWidth, 1.5 * halfDepth, 1);
      radius = next.radius;
      center.set(...next.center);
      yawTarget = next.yaw;
      yaw = still ? next.yaw : next.yaw - (isFirst ? 0.7 : 0.45);
      pitch = pitchTarget = next.pitch;
      turnSpeed = 0;
      appear = still ? 1 : 0;
      render();
      wake();
      if (still) return;
      window.setTimeout(() => {
        if (!isDisposed && model === next && !drag) next.intro();
      }, INTRO_DELAY_MS);
    },
    update: (state) => {
      if (!modelId) return;
      const own = request;
      load(modelId, state).then(
        () => {
          if (isDisposed || own !== request || !model) return;
          paint(state);
          model.update(state);
          wake();
        },
        () => {
          // The part did not load: the previous look stays.
        },
      );
    },
    act: () => {
      model?.act();
      wake();
    },
    mute: sound.mute,
    snapshot: async (label) => {
      if (!model) return null;
      const SIZE = 1200;
      const picture = document.createElement("canvas");
      picture.width = picture.height = SIZE;
      const context = picture.getContext("2d");
      if (!context) return null;
      renderer.setPixelRatio(1);
      renderer.setSize(SIZE, SIZE, false);
      placeCamera(SIZE, SIZE);
      renderer.render(scene, camera);
      context.fillStyle = "#dde7ea";
      context.fillRect(0, 0, SIZE, SIZE);
      context.drawImage(canvas, 0, 0);
      context.font = `500 28px ${getComputedStyle(document.body).fontFamily}`;
      context.fillStyle = "#4a6165";
      context.fillText(`Magic Puzzle · ${label}`, 40, SIZE - 40, SIZE - 80);
      render();
      return new Promise((resolve) => picture.toBlob(resolve, "image/jpeg", 0.92));
    },
    dispose: () => {
      isDisposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      viewObserver.disconnect();
      sound.close();
      scene.traverse((object) => isMesh(object) && object.geometry.dispose());
      Object.values(materials).forEach((material) => material.dispose());
      ground.material.dispose();
      spot.material.dispose();
      spotTexture.dispose();
      reflections.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
