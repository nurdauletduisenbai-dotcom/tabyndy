import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { BOX_THICKNESS, type BoxModel, boxSize, createBox } from "./box-model";
import { buildPieces, loadCut, loadReliefMap, type PieceGeometry, UNIT } from "./piece-geometry";
import { BASE_MM, describe, FIRST_SETUP, type PuzzlePlace, type PuzzleSetup, shapeOf } from "./places";

/** What the visitor changed last: the camera turns to where it shows best. */
export type Focus = "place" | "cut" | "size" | "height" | "box";

export interface PuzzleScene {
  show: (setup: PuzzleSetup, focus: Focus) => Promise<void>;
  /** Scatters the pieces over the table, or puts them together again. */
  scatter: (isScattered: boolean) => void;
  lookFromAbove: (isAbove: boolean) => void;
  turn: (radians: number) => void;
  /** A picture of the finished puzzle, whatever the model is doing at the moment. */
  snapshot: (setup: PuzzleSetup, caption: string) => Promise<Blob | null>;
  dispose: () => void;
}

interface SceneOptions {
  /** No motion, for people who prefer it reduced. */
  still: boolean;
  onUse: () => void;
}

const PITCH: Record<Focus, number> = { place: 0.78, cut: 1.02, size: 0.82, height: 0.42, box: 0.5 };
/** Peaks and towers stand out best from a lower point than a flat country. */
const LOW_PLACE_PITCH = 0.56;
const ABOVE = 1.5;
const REST_YAW = -0.24;
const SWAY_SECONDS = 14;
const SNAPSHOT = { width: 1000, height: 800 };
/** Room for the buttons under the model on a narrow stage, in pixels. */
const TOOLS_ROOM = 60;
const NARROW_STAGE = 600;
/** Width, depth and height: the point of each label that sits on its line, as a share of the label. */
const LABEL_ANCHORS = [0.5, 0.5, 0.88];
const LABEL_MARGIN = 6;

/** Values that describe where a piece is: shift, turn and size. */
const X = 0;
const Y = 1;
const Z = 2;
const TURN_X = 3;
const TURN_Y = 4;
const TURN_Z = 5;
const SCALE = 6;
const POSE = 7;

const placePitch = (kind: PuzzlePlace["kind"]) => (kind === "country" ? PITCH.place : LOW_PLACE_PITCH);

const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeIn = (t: number) => t * t;
const easeInOut = (t: number) => t * t * (3 - 2 * t);

/** The cut puzzle: all pieces in two draw calls, each piece free to move. */
class Pieces {
  readonly group = new THREE.Group();
  private tops: THREE.BatchedMesh;
  private bases: THREE.BatchedMesh;
  private count: number;
  private pose: Float32Array;
  private from: Float32Array;
  private to: Float32Array;
  private start: Float32Array;
  private length: Float32Array;
  private ease = easeOut;
  private clock = 0;
  private end = 0;

  constructor(
    private pieces: PieceGeometry[],
    top: THREE.Material,
    base: THREE.Material,
  ) {
    this.count = pieces.length;
    const sizeOf = (key: "top" | "base") =>
      pieces.reduce(
        (sum, piece) => ({
          vertices: sum.vertices + piece[key].attributes.position.count,
          indices: sum.indices + (piece[key].index?.count ?? 0),
        }),
        { vertices: 0, indices: 0 },
      );
    const batch = (key: "top" | "base", material: THREE.Material) => {
      const { vertices, indices } = sizeOf(key);
      const mesh = new THREE.BatchedMesh(this.count, vertices, indices, material);
      for (const piece of pieces) {
        mesh.addInstance(mesh.addGeometry(piece[key]));
        piece[key].dispose();
      }
      mesh.perObjectFrustumCulled = mesh.sortObjects = mesh.frustumCulled = false;
      mesh.castShadow = mesh.receiveShadow = true;
      this.group.add(mesh);
      return mesh;
    };
    this.tops = batch("top", top);
    this.bases = batch("base", base);
    const values = this.count * POSE;
    [this.pose, this.from, this.to] = [0, 0, 0].map(() => new Float32Array(values));
    [this.start, this.length] = [0, 0].map(() => new Float32Array(this.count));
  }

  get isMoving() {
    return this.clock < this.end;
  }

  /** Sends every piece to a new pose; `plan` gives the pose, the delay and the time it takes. */
  send(
    plan: (piece: PieceGeometry, i: number) => { to: number[]; delay: number; time: number },
    ease = easeOut,
    from?: (piece: PieceGeometry, i: number) => number[],
  ) {
    this.clock = this.end = 0;
    this.ease = ease;
    this.pieces.forEach((piece, i) => {
      const { to, delay, time } = plan(piece, i);
      if (from) this.pose.set(from(piece, i), i * POSE);
      this.to.set(to, i * POSE);
      this.start[i] = delay;
      this.length[i] = time;
      this.end = Math.max(this.end, delay + time);
    });
    this.from.set(this.pose);
  }

  advance(seconds: number) {
    this.clock += seconds;
    for (let i = 0; i < this.count; i++) {
      const share = THREE.MathUtils.clamp((this.clock - this.start[i]) / (this.length[i] || 1e-6), 0, 1);
      const eased = this.ease(share);
      for (let k = i * POSE; k < (i + 1) * POSE; k++) {
        this.pose[k] = this.from[k] + (this.to[k] - this.from[k]) * eased;
      }
    }
  }

  /** Writes the poses to the graphics card, for the relief and base height of the moment. */
  apply(relief: number, base: number) {
    const matrix = new THREE.Matrix4();
    const turn = new THREE.Quaternion();
    const angles = new THREE.Euler();
    const centre = new THREE.Vector3();
    const up = new THREE.Vector3();
    const position = new THREE.Vector3();
    const size = new THREE.Vector3();
    this.pieces.forEach(({ x, z }, i) => {
      const at = i * POSE;
      const pose = this.pose;
      const scale = Math.max(pose[at + SCALE], 1e-3);
      turn.setFromEuler(angles.set(pose[at + TURN_X], pose[at + TURN_Y], pose[at + TURN_Z]));
      centre.set(x * scale, 0, z * scale).applyQuaternion(turn);
      position.set(x + pose[at + X], pose[at + Y], z + pose[at + Z]).sub(centre);
      this.bases.setMatrixAt(i, matrix.compose(position, turn, size.set(scale, scale * base, scale)));
      position.add(up.set(0, base * scale, 0).applyQuaternion(turn));
      this.tops.setMatrixAt(i, matrix.compose(position, turn, size.set(scale, scale * relief, scale)));
    });
  }

  /** Puts the pieces together for one picture, then back where they were. */
  whileAssembled(draw: () => void) {
    const live = this.pose.slice();
    for (let i = 0; i < this.count; i++) this.pose.set(HOME, i * POSE);
    draw();
    this.pose.set(live);
  }

  hit(raycaster: THREE.Raycaster) {
    return raycaster.intersectObject(this.tops, false)[0]?.batchId;
  }

  /** Lifts one piece out of the picture and lets it drop back. */
  lift(index: number, isUp: boolean) {
    this.send((_, i) => {
      const to = i === index && isUp ? [0, 13, 0, 0.25, 0.2, 0, 1] : HOME;
      return { to, delay: 0, time: isUp ? 0.3 : 0.38 };
    }, isUp ? easeOut : easeIn);
  }

  dispose() {
    this.group.removeFromParent();
    this.tops.dispose();
    this.bases.dispose();
  }
}

const HOME = [0, 0, 0, 0, 0, 0, 1];

/** A steady pseudo-random number from 0 to 1 for each piece. */
const chance = (i: number, salt: number) => {
  const value = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

function disposeAll(root: THREE.Object3D) {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh) && !(object instanceof THREE.LineSegments)) return;
    const mesh = object as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
    mesh.geometry.dispose();
    mesh.material.dispose();
  });
}

export function createPuzzleScene(stage: HTMLElement, { still, onUse }: SceneOptions): PuzzleScene {
  const isSmall = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.touchAction = "pan-y";
  stage.append(canvas);

  const scene = new THREE.Scene();
  const generator = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const reflections = generator.fromScene(room, 0.04);
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.55;
  room.dispose();
  generator.dispose();

  const sun = new THREE.DirectionalLight("#fff3dc", 2.5);
  sun.position.set(-420, 560, -260);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(isSmall ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 100, far: 1500 });
  sun.shadow.radius = 3;
  sun.shadow.bias = -8e-4;
  sun.shadow.normalBias = 0.8;
  const fill = new THREE.DirectionalLight("#cfe6f2", 0.55);
  fill.position.set(300, 260, 420);
  scene.add(sun, fill);

  const table = new THREE.Mesh(
    new THREE.PlaneGeometry(3000, 3000),
    new THREE.ShadowMaterial({ color: "#122f33", opacity: 0.24 }),
  );
  table.rotation.x = -Math.PI / 2;
  table.receiveShadow = true;
  scene.add(table);

  const topMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, shadowSide: THREE.DoubleSide });
  const cityMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.78,
    flatShading: true,
    shadowSide: THREE.DoubleSide,
  });
  const baseMaterial = new THREE.MeshStandardMaterial({ color: "#25565a", roughness: 0.7, shadowSide: THREE.DoubleSide });

  const lineMaterial = new THREE.LineBasicMaterial({ color: "#4a6165" });
  const lines = new THREE.LineSegments(new THREE.BufferGeometry(), lineMaterial);
  lines.frustumCulled = false;
  scene.add(lines);
  const labels = Array.from({ length: LABEL_ANCHORS.length }, () => {
    const label = document.createElement("span");
    label.className = "pz-size";
    label.setAttribute("aria-hidden", "true");
    stage.append(label);
    return label;
  });
  let labelWidths = labels.map(() => 0);

  const camera = new THREE.PerspectiveCamera(28, 1, 40, 6000);
  const target = new THREE.Vector3();

  let pieces: Pieces | null = null;
  let box: BoxModel | null = null;
  let boxKey = "";
  let shownKey = "";
  let current: PuzzleSetup | null = null;
  let isScattered = false;
  let lifted: number | null = null;
  let request = 0;

  /** What is drawn now, and where it is heading. */
  const now = { width: 330, aspect: 1.786, relief: 0, box: 0, spread: 0, yaw: REST_YAW, pitch: 0.95, labels: 0 };
  const goal = { ...now };
  let boxGoalSize = { width: 180, height: 155 };
  let yawSpeed = 0;
  let drag: { x: number; y: number; moved: number } | null = null;
  let sway = still ? 0 : SWAY_SECONDS;
  let time = 0;
  let frame = 0;
  let lastFrame = 0;
  let isOnScreen = true;
  let disposed = false;

  const extent = () => ({ halfWidth: now.width / 2, halfDepth: now.width / now.aspect / 2 });

  let toolsShare = 0;

  /** Moves the camera back just enough for everything to fit, for any angle and shape of the stage. */
  const frameView = () => {
    const { halfWidth, halfDepth } = extent();
    // A bigger puzzle has to look bigger, so the view follows its size only in part.
    const widest = current ? shapeOf(describe(current).place).widths[2] / 2 : halfWidth;
    const grow = 1 + (widest / halfWidth - 1) * 0.3;
    const spread = now.spread;
    const left = -halfWidth * (grow + 0.55 * spread) - 24;
    const right = halfWidth * (grow + 0.55 * spread) + 12;
    const back = -halfDepth * (grow + 0.75 * spread) - now.box * 84;
    const front = halfDepth * (grow + 0.75 * spread) + 24;
    const top = Math.max(now.relief * now.width, now.box * boxGoalSize.height);

    target.set((left + right) / 2, top * 0.36, (back + front) / 2);
    const yaw = now.yaw + (still ? 0 : Math.sin(time * 0.55) * 0.09 * Math.min(sway / 3, 1));
    const direction = new THREE.Vector3(
      Math.sin(yaw) * Math.cos(now.pitch),
      Math.sin(now.pitch),
      Math.cos(yaw) * Math.cos(now.pitch),
    );
    const across = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const upward = new THREE.Vector3().crossVectors(direction, across);
    const tanY = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const tanX = tanY * camera.aspect;
    const roomY = tanY * (1 - toolsShare) * 0.94;
    const point = new THREE.Vector3();
    let distance = 0;
    for (const x of [left, right]) {
      for (const z of [back, front]) {
        for (const y of [0, z === back ? top : now.relief * now.width * 0.6]) {
          point.set(x, y, z).sub(target);
          const towards = point.dot(direction);
          distance = Math.max(
            distance,
            towards + Math.abs(point.dot(across)) / tanX,
            towards + Math.abs(point.dot(upward)) / roomY,
          );
        }
      }
    }
    camera.position.copy(target).addScaledVector(direction, distance * 1.03);
    camera.up.set(0, 1, 0);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  };

  const drawSizes = (width: number, height: number) => {
    const { halfWidth, halfDepth } = extent();
    const total = now.relief * now.width + BASE_MM;
    const [x, z] = [-halfWidth - 11, halfDepth + 11];
    const marks = [
      [-halfWidth, 0.4, z, halfWidth, 0.4, z],
      [-halfWidth, 0.4, z - 4, -halfWidth, 0.4, z + 4],
      [halfWidth, 0.4, z - 4, halfWidth, 0.4, z + 4],
      [x, 0.4, -halfDepth, x, 0.4, halfDepth],
      [x - 4, 0.4, -halfDepth, x + 4, 0.4, -halfDepth],
      [x - 4, 0.4, halfDepth, x + 4, 0.4, halfDepth],
      [x, 0.4, z, x, total, z],
      [x - 4, total, z, x + 4, total, z],
    ].flat();
    const position = lines.geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
    if (position) {
      (position.array as Float32Array).set(marks);
      position.needsUpdate = true;
    } else {
      lines.geometry.setAttribute("position", new THREE.Float32BufferAttribute(marks, 3));
    }
    lines.visible = now.labels > 0.5;
    const isFlatView = now.pitch > 1.15;
    const places: [number, number, number, boolean][] = [
      [0, 0, z + 2, true],
      [x - 2, 0, 0, true],
      [x, total + 2, z, !isFlatView],
    ];
    const at = new THREE.Vector3();
    places.forEach(([px, py, pz, isShown], i) => {
      at.set(px, py, pz).project(camera);
      const label = labels[i];
      label.style.opacity = isShown && now.labels > 0.5 ? "1" : "0";
      const left = ((at.x + 1) / 2) * width - labelWidths[i] * LABEL_ANCHORS[i];
      const inside = THREE.MathUtils.clamp(left, LABEL_MARGIN, width - labelWidths[i] - LABEL_MARGIN);
      label.style.transform = `translate(${inside.toFixed(1)}px, ${(((1 - at.y) / 2) * height).toFixed(1)}px)`;
    });
  };

  /** Puts everything in its place for a picture of this size, in pixels. */
  const arrange = (width: number, height: number, toolsRoom: number, isChanged: boolean) => {
    toolsShare = toolsRoom / height;
    camera.aspect = width / height;
    camera.setViewOffset(width, height, 0, toolsRoom / 2, width, height);
    if (box) {
      box.group.position.set(0, 0, -extent().halfDepth - 46 - BOX_THICKNESS / 2);
      box.place(now.box);
    }
    if (pieces && isChanged) {
      const scale = now.width / UNIT;
      pieces.group.scale.setScalar(scale);
      pieces.apply(now.relief * UNIT, BASE_MM / scale);
    }
    frameView();
    if (isChanged) renderer.shadowMap.needsUpdate = true;
  };

  const render = (isChanged: boolean) => {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.floor(width * density) || canvas.height !== Math.floor(height * density)) {
      renderer.setPixelRatio(density);
      renderer.setSize(width, height);
    }
    arrange(width, height, width < NARROW_STAGE ? TOOLS_ROOM : 0, isChanged);
    drawSizes(width, height);
    renderer.render(scene, camera);
  };

  const tick = (stamp: number) => {
    frame = 0;
    if (disposed) return;
    const seconds = lastFrame ? Math.min((stamp - lastFrame) / 1000, 0.05) : 1 / 60;
    time += seconds;
    const isBuilding = !!pieces?.isMoving;
    pieces?.advance(still ? 100 : seconds);

    let isEasing = false;
    const rates = { width: 7, aspect: 9, relief: 5.5, box: 0, spread: 5, yaw: 5, pitch: 4.5, labels: 12 };
    for (const key of Object.keys(goal) as (keyof typeof goal)[]) {
      const gap = goal[key] - now[key];
      if (!gap) continue;
      if (key === "box") {
        const step = (still ? 9 : 1.35) * seconds;
        now.box = Math.abs(gap) <= step ? goal.box : now.box + Math.sign(gap) * step;
      } else {
        const limit = key === "width" ? 0.05 : 4e-4;
        now[key] = still || Math.abs(gap) < limit ? goal[key] : now[key] + gap * (1 - Math.exp(-rates[key] * seconds));
      }
      isEasing = true;
    }
    if (!drag && Math.abs(yawSpeed) > 1e-4) {
      now.yaw = goal.yaw = now.yaw + yawSpeed * seconds * 60;
      yawSpeed *= Math.exp(-5 * seconds);
      isEasing = true;
    }
    if (sway > 0) sway = Math.max(0, sway - seconds);
    render(isBuilding || isEasing || !lastFrame);
    const isMoving = isBuilding || isEasing || sway > 0;
    lastFrame = isMoving ? stamp : 0;
    if (isMoving && isOnScreen) requestRender();
  };

  const requestRender = () => {
    if (!frame && !disposed) frame = requestAnimationFrame(tick);
  };

  const wait = (seconds: number) => new Promise((resolve) => setTimeout(resolve, still ? 0 : seconds * 1000));

  const flyAway = (moving: Pieces) => {
    moving.send(({ x, z }, i) => ({
      to: [x * 0.25, 26 + chance(i, 1) * 14, z * 0.25, chance(i, 2) - 0.5, chance(i, 3) - 0.5, 0, 0],
      delay: chance(i, 4) * 0.12,
      time: 0.28,
    }), easeIn);
  };

  const flyIn = (moving: Pieces) => {
    moving.send(
      ({ x, z }, i) => ({ to: HOME, delay: 0.05 + (Math.hypot(x, z) / 60) * 0.75 + chance(i, 5) * 0.2, time: 0.62 }),
      easeOut,
      ({ x, z }, i) => [
        x * 0.45 + (chance(i, 6) - 0.5) * 24,
        40 + chance(i, 7) * 30,
        z * 0.45 + (chance(i, 8) - 0.5) * 24,
        (chance(i, 9) - 0.5) * 2.2,
        (chance(i, 10) - 0.5) * 2.6,
        (chance(i, 11) - 0.5) * 2.2,
        0,
      ],
    );
  };

  const scatterPieces = (moving: Pieces) => {
    moving.send(({ x, z }, i) => {
      const angle = chance(i, 12) * Math.PI * 2;
      const reach = Math.sqrt(chance(i, 13));
      const depth = UNIT / now.aspect;
      return {
        to: [
          Math.cos(angle) * reach * UNIT * 0.72 - x,
          chance(i, 14) * 5,
          Math.sin(angle) * reach * depth * 0.82 - z,
          0,
          (chance(i, 15) - 0.5) * 5,
          0,
          1,
        ],
        delay: chance(i, 16) * 0.25,
        time: 0.75,
      };
    }, easeInOut);
  };

  const removeBox = () => {
    box?.dispose();
    box = null;
    boxKey = "";
  };

  const show = async (setup: PuzzleSetup, focus: Focus) => {
    const mine = ++request;
    const { place, width, pieces: count, size, totalMm, boxText } = describe(setup);
    const shape = shapeOf(place);
    const key = `${place.id}/${setup.cut}`;
    const isNewCut = key !== shownKey;
    const loading = Promise.all([loadReliefMap(place), loadCut(shape.cuts[setup.cut].file), loadCut(shape.cuts[0].file)]);
    const isFirst = !current;
    if (!isFirst) {
      goal.pitch = focus === "place" ? placePitch(place.kind) : PITCH[focus];
      if (focus === "box" || focus === "height") goal.yaw = REST_YAW;
    }
    if (isNewCut && pieces) {
      flyAway(pieces);
      goal.labels = 0;
      requestRender();
    }
    const [[relief, cut, coarse]] = await Promise.all([loading, isNewCut && pieces ? wait(0.36) : null]);
    if (mine !== request || disposed) return;

    current = setup;
    goal.width = width;
    goal.aspect = shape.aspect;
    goal.relief = place.relief[setup.height];
    if (isFirst) Object.assign(now, { width, aspect: shape.aspect });
    if (isNewCut) {
      pieces?.dispose();
      const material = relief.isCity ? cityMaterial : topMaterial;
      material.map?.dispose();
      const map = new THREE.Texture(relief.picture);
      map.colorSpace = THREE.SRGBColorSpace;
      map.flipY = false;
      map.anisotropy = 8;
      map.needsUpdate = true;
      material.map = map;
      material.needsUpdate = true;
      let cells = isSmall ? 230 : 350;
      if (relief.isCity) cells = isSmall ? 270 : 400;
      pieces = new Pieces(buildPieces(relief, cut, cells), material, baseMaterial);
      scene.add(pieces.group);
      now.aspect = goal.aspect;
      isScattered = false;
      lifted = null;
      goal.spread = 0;
      if (place.id !== shownKey.split("/")[0]) now.relief = 0;
      shownKey = key;
      flyIn(pieces);
    }
    goal.labels = isScattered ? 0 : 1;
    labels[0].textContent = `${Math.round(width / 10)} см`;
    labels[1].textContent = `${Math.round(width / shape.aspect / 10)} см`;
    labels[2].textContent = `высота ${totalMm} мм`;
    labelWidths = labels.map((label) => label.offsetWidth);

    const nextBoxKey = setup.box ? [setup.box, setup.size, place.id, count, boxText].join("/") : "";
    if (!nextBoxKey) {
      goal.box = 0;
    } else if (nextBoxKey !== boxKey) {
      await document.fonts.load("800 60px Geologica", boxText).catch(() => []);
      if (mine !== request || disposed) return;
      const isSameBox = boxKey.startsWith(`${setup.box}/${setup.size}/${place.id}/`);
      removeBox();
      boxKey = nextBoxKey;
      boxGoalSize = boxSize(setup.size);
      const miniature = setup.box === "plastik" ? buildPieces(relief, coarse, 110) : [];
      box = createBox(setup.box ?? "karton", setup.size, { text: boxText, pieces: count, size }, relief, cut, miniature);
      scene.add(box.group);
      if (!isSameBox) now.box = Math.min(now.box, 0.25);
      goal.box = 1;
    } else {
      goal.box = 1;
    }
    lastFrame = 0;
    requestRender();
  };

  const raycaster = new THREE.Raycaster();
  const pickPiece = (event: PointerEvent) => {
    if (!pieces || isScattered || pieces.isMoving) return;
    const { left, top, width, height } = canvas.getBoundingClientRect();
    raycaster.setFromCamera(
      new THREE.Vector2(((event.clientX - left) / width) * 2 - 1, 1 - ((event.clientY - top) / height) * 2),
      camera,
    );
    const index = pieces.hit(raycaster);
    if (index === undefined && lifted === null) return;
    const isSame = index === undefined || index === lifted;
    pieces.lift(isSame ? (lifted ?? 0) : index, !isSame);
    lifted = isSame ? null : index;
    requestRender();
  };

  const onPointerDown = (event: PointerEvent) => {
    drag = { x: event.clientX, y: event.clientY, moved: 0 };
    yawSpeed = 0;
    goal.yaw = now.yaw;
    canvas.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent) => {
    if (!drag) return;
    const [dx, dy] = [event.clientX - drag.x, event.clientY - drag.y];
    drag = { x: event.clientX, y: event.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) };
    if (drag.moved < 5) return;
    const step = (-dx * 3.6) / Math.max(stage.clientWidth, 380);
    now.yaw = goal.yaw = now.yaw + step;
    yawSpeed = still ? 0 : THREE.MathUtils.clamp(step, -0.03, 0.03);
    if (event.pointerType === "mouse") {
      now.pitch = goal.pitch = THREE.MathUtils.clamp(now.pitch + dy * 0.006, 0.2, ABOVE);
    }
    sway = 0;
    onUse();
    requestRender();
  };
  const onPointerUp = (event: PointerEvent) => {
    if (drag && drag.moved < 5) {
      pickPiece(event);
      sway = 0;
      onUse();
    }
    drag = null;
    requestRender();
  };
  const onPointerCancel = () => {
    drag = null;
    requestRender();
  };
  const redraw = () => {
    lastFrame = 0;
    requestRender();
  };
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerCancel);
  canvas.addEventListener("webglcontextrestored", redraw);
  const resize = new ResizeObserver(redraw);
  resize.observe(stage);
  const viewObserver = new IntersectionObserver(([entry]) => {
    isOnScreen = entry.isIntersecting;
    if (isOnScreen) redraw();
  });
  viewObserver.observe(stage);

  return {
    show,
    scatter(next) {
      if (!pieces || isScattered === next) return;
      isScattered = next;
      lifted = null;
      goal.spread = next ? 1 : 0;
      goal.labels = next ? 0 : 1;
      goal.pitch = next ? 0.95 : placePitch(describe(current ?? FIRST_SETUP).place.kind);
      if (next) scatterPieces(pieces);
      else
        pieces.send(({ x, z }, i) => ({
          to: HOME,
          delay: (Math.hypot(x, z) / 60) * 0.9 + chance(i, 17) * 0.2,
          time: 0.7,
        }), easeInOut);
      requestRender();
    },
    lookFromAbove(isAbove) {
      goal.pitch = isAbove ? ABOVE : placePitch(describe(current ?? FIRST_SETUP).place.kind);
      goal.yaw = isAbove ? 0 : REST_YAW;
      yawSpeed = sway = 0;
      requestRender();
    },
    turn(radians) {
      goal.yaw += radians;
      sway = 0;
      requestRender();
    },
    async snapshot(setup, caption) {
      if (!pieces || current !== setup) return null;
      const { width, height } = SNAPSHOT;
      const picture = document.createElement("canvas");
      picture.width = width;
      picture.height = height;
      const context = picture.getContext("2d");
      if (!context) return null;
      const live = { ...now };
      const pitch = setup.box ? PITCH.box : placePitch(describe(setup).place.kind);
      Object.assign(now, goal, { spread: 0, yaw: REST_YAW, pitch });
      pieces.whileAssembled(() => {
        arrange(width, height, 0, true);
        lines.visible = false;
        renderer.setPixelRatio(1);
        renderer.setSize(width, height, false);
        renderer.render(scene, camera);
      });
      context.fillStyle = "#dde7ea";
      context.fillRect(0, 0, width, height);
      context.drawImage(canvas, 0, 0);
      context.font = `500 24px ${getComputedStyle(document.body).fontFamily}`;
      context.fillStyle = "#4a6165";
      context.fillText(`Magic Puzzle · ${caption}`, 36, height - 32, width - 72);
      Object.assign(now, live);
      render(true);
      return new Promise((resolve) => picture.toBlob(resolve, "image/jpeg", 0.9));
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      viewObserver.disconnect();
      pieces?.dispose();
      removeBox();
      disposeAll(scene);
      for (const material of [topMaterial, cityMaterial, baseMaterial]) {
        material.map?.dispose();
        material.dispose();
      }
      reflections.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      labels.forEach((label) => label.remove());
      canvas.remove();
    },
  };
}
