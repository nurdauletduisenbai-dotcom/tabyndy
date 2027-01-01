import {
  Color,
  DirectionalLight,
  Fog,
  Group,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Scene,
  ShadowMaterial,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  aimCamera, arrange, FIELD_OF_VIEW, fitDistance, type Item, mix, MIX_SIZE, type Spot, viewOf,
} from "./arrangement";
import type { ThingId } from "./ideas";
import type { Mark } from "./mark";
import { accentOf, type BodyColor, buildThing, raise, type ThingPart } from "./things";
import { loadThings } from "./things-file";

export interface Show {
  mark: Mark;
  names: Mark[];
  title: Mark | null;
  /** Stands in front of a mixed batch. */
  words: Mark;
  item: Item;
  body: BodyColor;
  quantity: number;
}

export interface StudioScene {
  show: (next: Show) => void;
  turn: (angle: number) => void;
  dispose: () => void;
}

const BACKGROUND = "#dee1e4";
/** Above this many pieces light models are used. */
const DETAILED_UP_TO = 60;
/** Names in a mixed batch bigger than one of each. */
const MIX_NAMES = 6;
const MIX_CELL = new Vector3(118, 138, 90);
/** Room in front of a mixed batch for the words. */
const WORDS_SPACE = 92;
const WORDS = "words";
const FAR_SUN = 5200;

const hairColors = ["#4b3428", "#1f1b1a", "#7a5232", "#2c2220", "#3a2a22", "#93623a", "#5c3d2a"].map(
  (color) => new Color(color),
);

/** All pieces with the same part are drawn as one mesh. */
interface Batch {
  mesh: InstancedMesh;
  kind: ThingId | typeof WORDS;
  part: ThingPart;
}

/** A batch of printed things with the visitor's logo, on a table that can be turned. */
export async function createStudioScene(
  container: HTMLElement,
  { still, onTurn }: { still: boolean; onTurn: () => void },
): Promise<StudioScene> {
  const things = await loadThings();
  const isSmallDevice = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
  const maxPieces = isSmallDevice ? 280 : 600;

  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.touchAction = "pan-y";
  container.append(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 10, 2e4);
  const fog = new Fog(BACKGROUND, 1, 2);
  scene.background = new Color(BACKGROUND);
  scene.fog = fog;
  const generator = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const reflections = generator.fromScene(room, 0.05);
  generator.dispose();
  room.dispose();
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.5;

  const sun = new DirectionalLight("#fffaf2", 3.1);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(isSmallDevice ? 1024 : 2048);
  sun.shadow.radius = 4;
  sun.shadow.bias = -4e-4;
  const ground = new Mesh(
    new PlaneGeometry(4e4, 4e4),
    new ShadowMaterial({ color: "#14171a", opacity: 0.34, fog: true }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  const table = new Group();
  scene.add(sun, sun.target, ground, table);

  let shown: Show | null = null;
  let batches: Batch[] = [];
  let spots: Spot[] = [];
  /** Size of one piece, or of one place in a mixed batch. */
  let pieceSize = new Vector3(1, 1, 1);
  const heights = new Map<ThingId, number>();
  const materials = new Map<string, MeshStandardMaterial>();
  let wordsZ = 0;

  /** The camera eases from where it is to where it should be. */
  const now = { distance: 0, height: 0, z: 0 };
  const target = { ...now };
  /** From 0 to 1 while the pieces drop onto the table. */
  let landed = 1;
  let yaw = 0;
  let yawTarget: number | null = null;
  let spin = 0;
  let dragX: number | null = null;
  let frame = 0;
  let previousTime = 0;
  let isDisposed = false;

  const nameCount = ({ item, quantity, names }: Show) => {
    if (item === "mix") return quantity <= MIX_SIZE ? 1 : MIX_NAMES;
    return names.length || 1;
  };

  const materialFor = ({ color, isMetal }: ThingPart) => {
    const key = `${color.getHexString()}${isMetal ? "-metal" : ""}`;
    let material = materials.get(key);
    if (!material) {
      material = new MeshStandardMaterial({
        color,
        roughness: isMetal ? 0.28 : 0.66,
        metalness: isMetal ? 1 : 0,
      });
      materials.set(key, material);
    }
    return material;
  };

  function clear() {
    for (const { mesh } of batches) {
      table.remove(mesh);
      mesh.geometry.dispose();
      mesh.dispose();
    }
    batches = [];
  }

  function addBatch(part: ThingPart, kind: Batch["kind"], count: number, isLight: boolean) {
    const mesh = new InstancedMesh(part.geometry, materialFor(part), count);
    mesh.castShadow = part.isBulky || !isLight;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    if (part.isHair) {
      for (let i = 0; i < count; i++) {
        mesh.setColorAt(i, hairColors[(part.isEverySecond ? 2 * i + 1 : i) % hairColors.length]);
      }
    }
    table.add(mesh);
    batches.push({ mesh, kind, part });
  }

  function build(next: Show) {
    clear();
    const { item, mark, title, words, body, quantity } = next;
    const isLight = quantity > DETAILED_UP_TO;
    const look = { mark, title, body, isLight, names: next.names.slice(0, nameCount(next)) };
    for (const kind of item === "mix" ? mix.map(([id]) => id) : [item]) {
      const { parts, size } = buildThing(kind, look, things);
      heights.set(kind, size.y);
      pieceSize = size;
      parts.forEach((part) => addBatch(part, kind, maxPieces, isLight));
    }
    if (item !== "mix") return;
    pieceSize = MIX_CELL;
    for (const { geometry } of raise(words, { width: 330, height: 36, depth: 14, bevel: 0.8 })) {
      geometry.computeBoundingBox();
      geometry.translate(0, -(geometry.boundingBox?.min.y ?? 0), 0);
      addBatch({ geometry, color: new Color(accentOf(mark)), isBulky: true }, WORDS, 1, isLight);
    }
  }

  /** Works out the places of the pieces and where the camera should stand. */
  function layOut() {
    if (!shown) return;
    const { item, quantity } = shown;
    const aspect = container.clientWidth / Math.max(container.clientHeight, 1);
    const view = viewOf(item, pieceSize);
    const inView = Math.min(quantity, isSmallDevice ? Math.round(0.5 * view.fit) : view.fit);
    const front = arrange(item, inView, aspect, view);
    const whole = arrange(item, Math.min(quantity, maxPieces), aspect, view);
    spots = whole.spots;
    const runsOn = inView < quantity;
    const wordsSpace = item === "mix" ? WORDS_SPACE : 0;
    const block = new Vector3(
      front.width - (view.stepX - pieceSize.x),
      pieceSize.y,
      front.depth - (view.stepZ - pieceSize.z) + wordsSpace,
    );
    let closer = 1;
    if (runsOn) closer = 0.9;
    else if (item === "mix") closer = 0.88;
    target.distance = fitDistance(block, aspect, view) * closer;
    target.height = pieceSize.y * (runsOn ? 0.2 : 0.45);
    target.z = runsOn ? whole.depth / 2 - 0.62 * front.depth + wordsSpace : wordsSpace / 2;
    wordsZ = whole.depth / 2 + 34;
  }

  const matrix = new Matrix4();
  const rotation = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const position = new Vector3();
  const scale = new Vector3();

  /** Pieces land one after another. */
  function place() {
    if (!shown) return;
    const names = nameCount(shown);
    const progress = (index: number) =>
      1 - (1 - MathUtils.clamp(1.7 * landed - (index / spots.length) * 0.7, 0, 1)) ** 3;
    for (const { mesh, kind, part } of batches) {
      let count = 0;
      if (kind === WORDS) {
        const rise = Math.max(progress(0), 1e-4);
        mesh.setMatrixAt(
          count++,
          matrix.compose(position.set(0, 0, wordsZ), rotation.identity(), scale.set(1, rise, 1)),
        );
      } else {
        let [ofKind, named] = [0, 0];
        spots.forEach((spot, index) => {
          if (spot.kind !== kind) return;
          if (part.isEverySecond && ofKind++ % 2 === 0) return;
          if (part.name !== undefined && named++ % names !== part.name) return;
          const done = progress(index);
          position.set(spot.x, (1 - done) * (heights.get(kind) ?? 60) * 0.9, spot.z);
          rotation.setFromAxisAngle(up, spot.turn);
          scale.setScalar(Math.max(done * spot.scale, 1e-4));
          mesh.setMatrixAt(count++, matrix.compose(position, rotation, scale));
        });
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  function render() {
    const { clientWidth: width, clientHeight: height } = container;
    if (!width || !height || !shown) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
    }
    const { distance, z } = now;
    camera.aspect = width / height;
    camera.near = 0.1 * distance;
    camera.far = 8 * distance;
    aimCamera(camera, { ...now, pitch: viewOf(shown.item, pieceSize).pitch });
    fog.near = 1.12 * distance;
    fog.far = 2.7 * distance;
    table.rotation.y = yaw;

    const reach = Math.min(0.62 * distance, FAR_SUN);
    // Flat things are lit from behind, so that the raised logo throws a shadow.
    const isFlat = shown.item === "tag" || shown.item === "box" || shown.item === "part";
    sun.target.position.set(0, 0, z - 0.12 * reach);
    sun.position.set(-1.05 * reach, 1.05 * reach, z + (isFlat ? -0.5 : 0.62) * reach);
    Object.assign(sun.shadow.camera, {
      left: -reach, right: reach, top: reach, bottom: -reach, near: 0.05 * reach, far: 3.4 * reach,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 5e-4 * reach;
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  }

  function wake() {
    if (frame || isDisposed) return;
    previousTime = 0;
    frame = requestAnimationFrame(tick);
  }

  function tick(time: number) {
    frame = 0;
    if (isDisposed) return;
    /** In frames of a 60 Hz screen. */
    const step = previousTime ? Math.min((time - previousTime) / 16.7, 8) : 1;
    previousTime = time;
    let isMoving = false;
    const approach = (value: number, goal: number, speed: number, closeEnough: number) => {
      if (still || Math.abs(goal - value) < closeEnough) return goal;
      isMoving = true;
      return value + (goal - value) * (1 - (1 - speed) ** step);
    };
    now.distance = approach(now.distance, target.distance, 0.12, 0.001 * target.distance);
    now.height = approach(now.height, target.height, 0.12, 0.05);
    now.z = approach(now.z, target.z, 0.12, 0.5);
    if (landed < 1) {
      landed = still ? 1 : Math.min(1, landed + 0.022 * step);
      isMoving = true;
      place();
    }
    if (dragX === null) {
      if (yawTarget !== null) {
        yaw = approach(yaw, yawTarget, 0.09, 0.002);
        if (yaw === yawTarget) yawTarget = null;
      } else if (Math.abs(spin) > 4e-4) {
        yaw += spin;
        spin *= 0.9;
        isMoving = true;
      }
    }
    render();
    if (isMoving) frame = requestAnimationFrame(tick);
  }

  const onPointerDown = (event: PointerEvent) => {
    dragX = event.clientX;
    spin = 0;
    yawTarget = null;
    canvas.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent) => {
    if (dragX === null) return;
    const angle = ((event.clientX - dragX) * 3.4) / Math.max(container.clientWidth, 380);
    dragX = event.clientX;
    yaw += angle;
    spin = still ? 0 : MathUtils.clamp(angle, -0.03, 0.03);
    if (angle) onTurn();
    wake();
  };
  const onPointerUp = () => {
    dragX = null;
    wake();
  };
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("webglcontextrestored", wake);
  const resizeObserver = new ResizeObserver(() => {
    layOut();
    place();
    Object.assign(now, target);
    wake();
  });
  resizeObserver.observe(container);

  return {
    show: (next) => {
      const previous = shown;
      const isNewItem = previous?.item !== next.item;
      const isSameLook =
        previous !== null &&
        !isNewItem &&
        previous.mark === next.mark &&
        previous.names === next.names &&
        previous.words === next.words &&
        previous.body === next.body &&
        previous.quantity > DETAILED_UP_TO === next.quantity > DETAILED_UP_TO &&
        nameCount(previous) === nameCount(next);
      shown = next;
      if (!isSameLook) build(next);
      layOut();
      if (isNewItem) {
        if (!previous || still) Object.assign(now, target);
        yawTarget = viewOf(next.item, pieceSize).yaw;
        yaw = still ? yawTarget : yawTarget - 0.5;
      }
      const isSameBatch = !isNewItem && previous?.quantity === next.quantity;
      landed = still || isSameBatch ? 1 : 0;
      place();
      wake();
    },
    turn: (angle) => {
      yawTarget = (yawTarget ?? yaw) + angle;
      wake();
    },
    dispose: () => {
      isDisposed = true;
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      clear();
      materials.forEach((material) => material.dispose());
      ground.geometry.dispose();
      ground.material.dispose();
      reflections.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
