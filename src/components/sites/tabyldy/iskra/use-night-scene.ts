"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import { type Pick, pickKey } from "../gora/pick";
import { fitToBlock, loadRelief, type Relief } from "../gora/relief";
import { reliefProblem } from "../gora/relief-problems";
import type { NightScene, Shot } from "./night/night-scene";

const NO_3D =
  "3D на этом устройстве не открылось, на экране фото для примера. Гору всё равно можно выбрать.";
/** The block under the mountain is as high as if a short name was engraved on it. */
const LETTER_HEIGHT = 13;

/** Starts the 3D scene in `stage` and keeps the chosen mountain in it. */
export function useNightScene(
  stage: RefObject<HTMLDivElement | null>,
  pick: Pick,
  { still, firstShot }: { still: boolean; firstShot: () => Shot },
) {
  const [scene, setScene] = useState<NightScene | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [shown, setShown] = useState<{ key: string; relief: Relief } | null>(null);
  const [lost, setLost] = useState<{ key: string; text: string } | null>(null);
  const key = pickKey(pick);

  const latest = useRef({ pick, firstShot });
  useEffect(() => {
    latest.current = { pick, firstShot };
  });

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    let current: NightScene | null = null;
    let isGone = false;
    import("./night/night-scene")
      .then(({ createNightScene }) => {
        if (isGone) return;
        current = createNightScene(element, { still, shot: latest.current.firstShot() });
        setScene(current);
      })
      .catch(() => !isGone && setHasFailed(true));
    return () => {
      isGone = true;
      current?.dispose();
      setScene(null);
      setShown(null);
    };
  }, [stage, still]);

  useEffect(() => {
    if (!scene) return;
    let isGone = false;
    loadRelief(latest.current.pick, { route: true, big: false })
      .then((relief) => {
        if (isGone) return;
        const { base, stretch } = fitToBlock(relief.heights, [0, 0], LETTER_HEIGHT);
        scene.show({ relief, base, stretch: stretch.tall });
        setShown({ key, relief });
        setLost(null);
      })
      .catch((error: unknown) => {
        if (!isGone) setLost({ key, text: reliefProblem(error) });
      });
    return () => {
      isGone = true;
    };
  }, [scene, key]);

  const isLost = lost?.key === key;
  let problem = hasFailed ? NO_3D : null;
  if (isLost) problem = lost.text;
  return {
    scene,
    hasFailed,
    isLive: shown !== null,
    isLost,
    problem,
    isBuilding: !problem && shown?.key !== key,
  };
}
