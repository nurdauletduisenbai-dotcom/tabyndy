import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { PieceGeometry, ReliefMap } from "./piece-geometry";
import { UNIT } from "./piece-geometry";
import type { BoxKind, Level } from "./places";

export const BOX_THICKNESS = 42;
const LID = 15;
export const boxSize = (size: Level) => {
  const width = [150, 180, 215][size];
  return { width, height: Math.round(width * 0.86) };
};

export interface BoxLabel {
  text: string;
  pieces: number;
  size: string;
}

const PICTURE = { width: 1100, height: 946 };
/** The stripe of map colours along the bottom of the lid. */
const STRIPE = ["#4ca3c7", "#2f6b4f", "#8dbd74", "#edc878", "#d39a58", "#7b5748"];

const LOOK: Record<BoxKind, { paper: string; ink: string; side: string; roughness: number; corner: number }> = {
  karton: { paper: "#fdf1d3", ink: "#122f33", side: "#c69c6d", roughness: 0.9, corner: 1.2 },
  plastik: { paper: "#25565a", ink: "#fdf1d3", side: "#25565a", roughness: 0.55, corner: 6 },
};

function drawLid(kind: BoxKind, label: BoxLabel, relief: ReliefMap, outlines: Float32Array[], aspect: number) {
  const canvas = document.createElement("canvas");
  canvas.width = PICTURE.width;
  canvas.height = PICTURE.height;
  const context = canvas.getContext("2d");
  if (!context) return canvas;
  const { paper, ink } = LOOK[kind];
  const family = getComputedStyle(document.body).fontFamily;
  const write = (text: string, x: number, y: number, size: number, room: number, align: CanvasTextAlign) => {
    context.textAlign = align;
    let fitted = size;
    do context.font = `800 ${fitted}px ${family}`;
    while (context.measureText(text).width > room && --fitted > 20);
    context.fillText(text, x, y);
  };
  context.fillStyle = paper;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = ink;
  write("Magic Puzzle", 64, 112, 62, 560, "left");
  write(`${label.pieces} дет.`, 1036, 112, 62, 380, "right");
  write(label.text, 64, 846, 76, 640, "left");
  write(label.size, 1036, 846, 44, 300, "right");
  STRIPE.forEach((color, i) => {
    context.fillStyle = color;
    context.fillRect((i * canvas.width) / STRIPE.length, 900, canvas.width / STRIPE.length + 1, 46);
  });
  if (kind === "plastik") return canvas;

  const { x, y, width } = pictureFrame(aspect);
  const outline = new Path2D();
  for (const points of outlines) {
    outline.moveTo(x + points[0] * width, y + points[1] * width);
    for (let i = 2; i < points.length; i += 2) outline.lineTo(x + points[i] * width, y + points[i + 1] * width);
    outline.closePath();
  }
  context.save();
  context.clip(outline);
  context.drawImage(relief.picture, x, y, width, width / aspect);
  context.restore();
  context.strokeStyle = "rgba(18, 47, 51, 0.55)";
  context.lineWidth = 2;
  context.stroke(outline);
  return canvas;
}

/** Where the map sits on the lid, in pixels of its picture. */
function pictureFrame(aspect: number) {
  const width = Math.min(972, 570 * aspect);
  return { x: (PICTURE.width - width) / 2, y: 445 - width / aspect / 2, width };
}

export interface BoxModel {
  group: THREE.Group;
  /** 0 while the box is away, 1 when it stands closed behind the puzzle. */
  place: (progress: number) => void;
  dispose: () => void;
}

/** A box that stands on its edge with the lid to the viewer. The printed one has the map in relief. */
export function createBox(
  kind: BoxKind,
  size: Level,
  label: BoxLabel,
  relief: ReliefMap,
  cut: { outlines: Float32Array[]; aspect: number },
  miniature: PieceGeometry[],
): BoxModel {
  const { width, height } = boxSize(size);
  const look = LOOK[kind];
  const group = new THREE.Group();
  const side = new THREE.MeshStandardMaterial({ color: look.side, roughness: look.roughness });
  const tray = new THREE.Mesh(
    new RoundedBoxGeometry(width - 3, height - 3, BOX_THICKNESS - 4, 3, look.corner),
    side,
  );
  tray.position.set(0, height / 2, -2);

  const lid = new THREE.Group();
  const shell = new THREE.Mesh(new RoundedBoxGeometry(width, height, LID, 4, look.corner), side);
  const texture = new THREE.CanvasTexture(drawLid(kind, label, relief, cut.outlines, cut.aspect));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const inset = kind === "plastik" ? 2 * look.corner : 0.6;
  const front = new THREE.Mesh(
    new THREE.PlaneGeometry(width - inset, height - inset),
    new THREE.MeshStandardMaterial({ map: texture, roughness: look.roughness }),
  );
  front.position.z = LID / 2 + 0.15;
  lid.add(shell, front);
  const [pictureWidth, pictureHeight] = [width - inset, height - inset];

  const map = new THREE.Texture(relief.picture);
  if (kind === "plastik") {
    map.flipY = false;
    map.colorSpace = THREE.SRGBColorSpace;
    map.needsUpdate = true;
    const material = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.7, flatShading: relief.isCity });
    const raised = new THREE.Group();
    for (const { top } of miniature) raised.add(new THREE.Mesh(top, material));
    const frame = pictureFrame(cut.aspect);
    const scale = ((frame.width / PICTURE.width) * pictureWidth) / UNIT;
    raised.scale.set(scale, 6, scale);
    raised.rotation.x = Math.PI / 2;
    raised.position.set(0, pictureHeight * (0.5 - 445 / PICTURE.height), LID / 2 + 0.2);
    lid.add(raised);
  }
  group.add(tray, lid);
  group.traverse((object) => {
    if (object instanceof THREE.Mesh) object.castShadow = object.receiveShadow = true;
  });
  front.castShadow = false;

  return {
    group,
    place(progress) {
      group.visible = progress > 0.01;
      const landed = 1 - (1 - progress) ** 3;
      const closed = THREE.MathUtils.clamp((progress - 0.45) / 0.55, 0, 1);
      group.position.y = (1 - landed) * 170;
      group.rotation.x = -0.09 - (1 - landed) * 0.5;
      lid.position.set(0, height / 2, BOX_THICKNESS / 2 - LID / 2 + 1 + (1 - closed) ** 2 * 62);
    },
    dispose() {
      group.removeFromParent();
      texture.dispose();
      map.dispose();
      group.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        const mesh = object as THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
        mesh.geometry.dispose();
        mesh.material.dispose();
      });
    },
  };
}
