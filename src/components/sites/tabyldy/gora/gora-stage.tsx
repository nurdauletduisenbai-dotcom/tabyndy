"use client";

import { useReducedMotion } from "motion/react";
import Image from "next/image";
import {
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import type { MountainScene } from "./mountain-scene";
import { type Height, type Pick, pickKey, type Stone } from "./pick";
import { loadRelief, type Relief } from "./relief";
import { reliefProblem } from "./relief-problems";

const NO_WEBGL = "3D не открылось в этом браузере. Пришлите маршрут, покажем превью в чате.";
const KEY_STEP = 0.35;

export interface GoraStageHandle {
  /** Resolves to null while the chosen mountain is not on the table yet. */
  snapshot: (label: string) => Promise<Blob | null>;
}

interface GoraStageProps {
  pick: Pick;
  /** The two engraved lines. */
  line1: string;
  line2: string;
  height?: Height;
  stone?: Stone;
  /** Show the route, if the mountain has one. */
  route?: boolean;
  sizes: string;
  priority?: boolean;
  className?: string;
  /** Called with the relief of the chosen mountain once it is built. */
  onRelief?: (key: string, relief: Relief) => void;
  ref?: Ref<GoraStageHandle>;
  children?: ReactNode;
}

/** Photo of the room with a 3D mountain on the table. The 3D code loads when the stage comes near. */
export function GoraStage({
  pick,
  line1,
  line2,
  height = "tall",
  stone = "grey",
  route = true,
  sizes,
  priority = false,
  className,
  onRelief,
  ref,
  children,
}: GoraStageProps) {
  const still = !!useReducedMotion();
  const stage = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<MountainScene | null>(null);
  const [built, setBuilt] = useState<{ key: string; relief: Relief } | null>(null);
  const [shown, setShown] = useState<Relief | null>(null);
  const [failure, setFailure] = useState<{ key: string; text: string } | null>(null);
  const [unsupported, setUnsupported] = useState(false);
  const [turned, setTurned] = useState(false);
  const [near, setNear] = useState(false);
  const key = pickKey(pick);
  const big = height === "big";

  /** What the scene starts with; later changes go through the effects below. */
  const latest = useRef({ height, stone, pick, onRelief });
  useEffect(() => {
    latest.current = { height, stone, pick, onRelief };
  });

  useImperativeHandle(
    ref,
    () => ({
      snapshot: async (label) =>
        scene && built?.key === key && shown === built.relief ? scene.snapshot(label) : null,
    }),
    [scene, built, shown, key],
  );

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    let current: MountainScene | null = null;
    let cancelled = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        import("./mountain-scene")
          .then(({ createMountainScene }) => {
            if (cancelled) return;
            const { height: firstHeight, stone: firstStone } = latest.current;
            current = createMountainScene(element, {
              still,
              height: firstHeight,
              stone: firstStone,
              onTurn: () => setTurned(true),
            });
            setScene(current);
          })
          .catch(() => setUnsupported(true));
      },
      { rootMargin: "240px" },
    );
    observer.observe(element);
    return () => {
      cancelled = true;
      observer.disconnect();
      current?.dispose();
      setScene(null);
      setShown(null);
    };
  }, [still]);

  useEffect(() => {
    if (!scene) return;
    let cancelled = false;
    loadRelief(latest.current.pick, { route, big })
      .then((relief) => {
        if (cancelled) return;
        setBuilt({ key, relief });
        setFailure(null);
        latest.current.onRelief?.(key, relief);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setFailure({ key, text: reliefProblem(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [scene, key, route, big]);

  useEffect(() => {
    if (!scene || !built) return;
    let cancelled = false;
    document.fonts
      .load('800 40px "Ysabeau Office"', `${line1}${line2}A`)
      .catch(() => [])
      .then(() => {
        if (cancelled) return;
        scene.show(built.relief, [line1, line2]);
        setShown(built.relief);
      });
    return () => {
      cancelled = true;
    };
  }, [scene, built, line1, line2]);

  useEffect(() => scene?.resize(height), [scene, height]);
  useEffect(() => scene?.setStone(stone), [scene, stone]);
  useEffect(() => scene?.zoom(near), [scene, near]);

  const live = shown !== null;
  const failed = failure?.key === key;
  let problem = unsupported ? NO_WEBGL : null;
  if (failed) problem = failure.text;
  const busy = !problem && (!live || built?.key !== key);

  let hint = "Загружаем 3D";
  if (live) hint = busy ? "Строим гору" : "Потяните, чтобы повернуть";

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.target !== event.currentTarget) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    scene?.turn(event.key === "ArrowLeft" ? -KEY_STEP : KEY_STEP);
    setTurned(true);
  };

  return (
    <div
      ref={stage}
      className={cn("gora-stage", className)}
      data-live={live || undefined}
      data-busy={busy || undefined}
      data-lost={failed || undefined}
      data-used={turned || undefined}
      role="group"
      aria-label="Гора в комнате, 3D. Стрелки влево и вправо поворачивают."
      aria-busy={busy}
      tabIndex={live ? 0 : undefined}
      onKeyDown={onKeyDown}
    >
      <div className="gora-photo">
        <Image src="/sites/tabyldy/gora/room.webp" alt="" fill sizes={sizes} draggable={false} data-room />
        <Image
          src="/sites/tabyldy/gora/stol.webp"
          alt="Каменная вершина на столе в гостиной: белая гора с красной тропой на серой каменной плите, рядом кружка"
          fill
          sizes={sizes}
          priority={priority}
          draggable={false}
          className="gora-poster"
        />
      </div>
      {!problem && <span className="gora-pill gora-hint top-3 left-3">{hint}</span>}
      {live && !problem && (
        <button type="button" className="gora-pill right-3 bottom-3" onClick={() => setNear((was) => !was)}>
          {near ? "Вся комната" : "Ближе"}
        </button>
      )}
      {problem && (
        <p role="status" className="gora-lost">
          {problem}
        </p>
      )}
      {children}
    </div>
  );
}
