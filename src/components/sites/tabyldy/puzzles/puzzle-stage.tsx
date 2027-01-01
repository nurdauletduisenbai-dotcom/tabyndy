"use client";

import { useReducedMotion } from "motion/react";
import Image from "next/image";
import { type KeyboardEvent, type ReactNode, type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { describe, type PuzzleSetup } from "./places";
import type { Focus, PuzzleScene } from "./puzzle-scene";

const KEY_STEP = 0.35;

export interface PuzzleStageHandle {
  /** Null while the model of this setup is not ready. */
  snapshot: (setup: PuzzleSetup, caption: string) => Promise<Blob | null>;
}

interface PuzzleStageProps {
  setup: PuzzleSetup;
  /** What changed last. */
  focus: Focus;
  className?: string;
  ref?: Ref<PuzzleStageHandle>;
  /** Shown over the model. */
  children?: ReactNode;
}

/** The live 3D puzzle over a still picture, which stays if the model cannot be shown. */
export function PuzzleStage({ setup, focus, className, ref, children }: PuzzleStageProps) {
  const still = !!useReducedMotion();
  const container = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<PuzzleScene | null>(null);
  const [shown, setShown] = useState<PuzzleSetup | null>(null);
  const [failed, setFailed] = useState<PuzzleSetup | "webgl" | null>(null);
  const [isUsed, setIsUsed] = useState(false);
  const [view, setView] = useState<{ scattered: boolean; above: boolean; of: PuzzleSetup }>();
  const isScattered = view?.of.placeId === setup.placeId && view.of.cut === setup.cut && view.scattered;
  const isAbove = view?.of === setup && view.above;

  useImperativeHandle(
    ref,
    () => ({ snapshot: async (wanted, caption) => scene?.snapshot(wanted, caption) ?? null }),
    [scene],
  );

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let created: PuzzleScene | null = null;
    let isGone = false;
    import("./puzzle-scene")
      .then(({ createPuzzleScene }) => {
        if (isGone) return;
        created = createPuzzleScene(element, { still, onUse: () => setIsUsed(true) });
        setScene(created);
      })
      .catch(() => setFailed("webgl"));
    return () => {
      isGone = true;
      created?.dispose();
      setScene(null);
      setShown(null);
    };
  }, [still]);

  useEffect(() => {
    if (!scene) return;
    let isStale = false;
    scene.show(setup, focus).then(
      () => {
        if (isStale) return;
        setShown(setup);
        setFailed(null);
      },
      () => {
        if (!isStale) setFailed(setup);
      },
    );
    return () => {
      isStale = true;
    };
  }, [scene, setup, focus]);

  const { place, pieces } = describe(setup);
  const isLive = !!shown;
  const isLost = failed === "webgl" || failed === setup;
  const isBusy = !isLost && shown?.placeId !== setup.placeId;

  let hint = isUsed || focus !== "place" ? "" : "Потяните, чтобы повернуть";
  if (isBusy) hint = isLive ? `Загружаем: ${place.name}` : "Загружаем 3D";

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.target !== event.currentTarget) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    scene?.turn(event.key === "ArrowLeft" ? KEY_STEP : -KEY_STEP);
    setIsUsed(true);
  };

  return (
    <div
      ref={container}
      className={cn("pz-stage", className)}
      data-live={isLive || undefined}
      role="group"
      aria-label={`3D-модель пазла: ${place.name}, деталей: ${pieces}. Стрелки влево и вправо поворачивают.`}
      aria-busy={isBusy}
      tabIndex={isLive ? 0 : undefined}
      onKeyDown={onKeyDown}
    >
      <div className="pz-poster">
        <Image
        src="/sites/tabyldy/puzzles/kazakhstan-3d-large.webp"
        alt="3D-пазл в форме Казахстана с рельефом: степь, горы и озёра"
        fill
        sizes="(min-width: 1024px) 760px, 100vw"
        priority
        draggable={false}
        className="object-contain"
      />
      </div>
      <p className="pz-hint m-0" data-off={!hint || isLost || undefined} aria-live="polite">
        {hint}
      </p>
      {isLost && (
        <p role="status" className="pz-lost m-0">
          {failed === "webgl"
            ? "3D не открылось в этом браузере. Выберите настройки, пришлём превью в чат."
            : "Модель не загрузилась. Проверьте интернет и выберите место ещё раз."}
        </p>
      )}
      {children}
      {isLive && !isLost && (
        <div className="pz-tools">
          <button
            type="button"
            className="pz-tool"
            aria-pressed={isAbove}
            onClick={() => {
              scene?.lookFromAbove(!isAbove);
              setView({ scattered: isScattered, above: !isAbove, of: setup });
            }}
          >
            {isAbove ? "Сбоку" : "Сверху"}
          </button>
          <button
            type="button"
            className="pz-tool"
            onClick={() => {
              scene?.scatter(!isScattered);
              setView({ scattered: !isScattered, above: false, of: setup });
              setIsUsed(true);
            }}
          >
            {isScattered ? "Собрать" : "Рассыпать"}
          </button>
        </div>
      )}
    </div>
  );
}
