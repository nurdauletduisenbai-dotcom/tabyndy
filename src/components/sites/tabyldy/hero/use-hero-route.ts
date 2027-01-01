"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Point } from "../route-line";

const WIDE = 960;

export interface HeroRoute {
  width: number;
  height: number;
  points: Point[];
}

/** Runs the route from the left edge to the name on the object in the active scene. */
function measure(section: HTMLElement, stage: HTMLElement, chips: HTMLElement): HeroRoute | null {
  const anchor = stage.querySelector('[data-scene-pos="active"] [data-anchor]');
  if (!anchor) return null;
  const hero = section.getBoundingClientRect();
  const stageBox = stage.getBoundingClientRect();
  const target = anchor.getBoundingClientRect();
  const wide = hero.width >= WIDE;

  const stageLeft = stageBox.left - hero.left;
  const endX = target.left - hero.left - 4;
  const endY = target.top - hero.top;
  const startY = wide
    ? chips.getBoundingClientRect().bottom - hero.top + 22
    : Math.min(endY + 64, stageBox.bottom - hero.top - 14);
  const turnX = wide
    ? stageLeft + Math.min(56, Math.max(24, (endX - stageLeft) * 0.3))
    : Math.min(24, endX - 8);

  // The table top in the background starts at this height.
  const horizon = stageBox.top - hero.top + stageBox.height * (wide ? 0.62 : 0.66);
  section.style.setProperty("--hz", `${horizon.toFixed(0)}px`);

  return {
    width: hero.width,
    height: hero.height,
    points: [[-24, startY], [turnX, startY], [turnX, endY], [endX, endY]],
  };
}

/**
 * Measures the hero and keeps the route in place. Attach the returned refs to the matching elements.
 * `settleMs` is how long a scene takes to stop moving after `sceneIndex` changes.
 */
export function useHeroRoute(sceneIndex: number, name: string, settleMs: number) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const chips = useRef<HTMLDivElement>(null);
  const headline = useRef<HTMLHeadingElement>(null);
  const [route, setRoute] = useState<HeroRoute | null>(null);

  const update = useCallback(() => {
    if (!section.current || !stage.current || !chips.current) return;
    const next = measure(section.current, stage.current, chips.current);
    if (next) setRoute(next);
  }, []);

  useLayoutEffect(() => {
    const observer = new ResizeObserver(update);
    for (const element of [section.current, stage.current, headline.current]) {
      if (element) observer.observe(element);
    }
    const fonts = document.fonts;
    void fonts.ready.then(update);
    fonts.addEventListener("loadingdone", update);
    return () => {
      observer.disconnect();
      fonts.removeEventListener("loadingdone", update);
    };
  }, [update]);

  // Once the scene stops moving, and again when the letters of the name have settled.
  useEffect(() => {
    const timers = [60, settleMs].map((delay) => window.setTimeout(update, delay));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [sceneIndex, name, settleMs, update]);

  return { route, section, stage, chips, headline };
}
