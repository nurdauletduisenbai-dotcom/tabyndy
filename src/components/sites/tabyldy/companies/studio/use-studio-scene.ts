"use client";

import { type RefObject, useEffect, useState } from "react";
import type { Item } from "./arrangement";
import { type Mark, traceImage, traceText } from "./mark";
import type { StudioScene } from "./studio-scene";
import type { BodyColor } from "./things";

const INK = "#1d1f22";
const TYPING_PAUSE_MS = 220;

/** Names on the example pieces. */
const people = [
  "Арман", "Айгерим", "Данияр", "Мария", "Ержан", "Юлия", "Тимур", "Динара",
  "Нурлан", "Алия", "Санжар", "Ольга", "Айбек", "Камила", "Руслан", "Жанна",
  "Денис", "Асель", "Ерлан", "Мадина", "Аскар", "Анна", "Максим", "Сауле",
];

export interface StudioLook {
  company: string;
  /** The uploaded logo; the company name is written out without one. */
  logo: Mark | null;
  words: string;
  item: Item;
  body: BodyColor;
  quantity: number;
}

interface StudioSceneOptions {
  still: boolean;
  onTurn: () => void;
}

/** The page font, once it can draw these letters. */
async function pageFont(letters: string) {
  const { fontFamily } = getComputedStyle(document.body);
  await document.fonts.load(`700 60px ${fontFamily}`, letters).catch(() => []);
  return fontFamily;
}

let ownLogo: Promise<Mark> | null = null;

function loadOwnLogo() {
  ownLogo ??= fetch("/sites/tabyldy/img/b2b/znak.svg")
    .then((response) => response.blob())
    .then(traceImage);
  return ownLogo;
}

/** The logo, or the company name, or the shop's own sign when there is neither. */
async function traceCompany(company: string, logo: Mark | null) {
  if (logo) return logo;
  if (!company.trim()) return loadOwnLogo();
  return traceText(company, { font: await pageFont(`${company}АяәҚ`), color: INK });
}

/** Opens the 3D stage when it is close to the screen and keeps it in step with the form. */
export function useStudioScene(
  stage: RefObject<HTMLElement | null>,
  { company, logo, words, item, body, quantity }: StudioLook,
  { still, onTurn }: StudioSceneOptions,
) {
  const [scene, setScene] = useState<StudioScene | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [mark, setMark] = useState<Mark | null>(null);
  const [lettering, setLettering] = useState<{ names: Mark[]; title: Mark | null } | null>(null);
  const [wordsMark, setWordsMark] = useState<Mark | null>(null);

  useEffect(() => {
    const container = stage.current;
    if (!container) return;
    let created: StudioScene | null = null;
    let isGone = false;
    const open = async () => {
      const { createStudioScene } = await import("./studio-scene");
      const next = await createStudioScene(container, { still, onTurn });
      if (isGone) return next.dispose();
      created = next;
      setScene(next);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        observer.disconnect();
        open().catch(() => setHasFailed(true));
      },
      { rootMargin: "200px" },
    );
    observer.observe(container);
    return () => {
      isGone = true;
      observer.disconnect();
      created?.dispose();
      setScene(null);
    };
  }, [stage, still, onTurn]);

  useEffect(() => {
    if (!scene) return;
    let isStale = false;
    const timer = window.setTimeout(async () => {
      const next = await traceCompany(company, logo).catch(() => null);
      if (next && !isStale) setMark(next);
    }, TYPING_PAUSE_MS);
    return () => {
      isStale = true;
      window.clearTimeout(timer);
    };
  }, [scene, company, logo]);

  useEffect(() => {
    if (!scene) return;
    let isStale = false;
    const timer = window.setTimeout(async () => {
      const next = traceText(words, { font: await pageFont(`${words}Аә`), color: INK, oneLine: true });
      if (next && !isStale) setWordsMark(next);
    }, TYPING_PAUSE_MS);
    return () => {
      isStale = true;
      window.clearTimeout(timer);
    };
  }, [scene, words]);

  useEffect(() => {
    if (!scene) return;
    let isStale = false;
    pageFont(people.join("")).then((font) => {
      if (isStale) return;
      const options = { font, color: INK, size: 46, oneLine: true };
      setLettering({
        names: people.flatMap((name) => traceText(name, options) ?? []),
        title: traceText("Сотрудник года", options),
      });
    });
    return () => {
      isStale = true;
    };
  }, [scene]);

  useEffect(() => {
    if (!scene || !mark || !lettering || !wordsMark) return;
    scene.show({ mark, ...lettering, words: wordsMark, item, body, quantity });
  }, [scene, mark, lettering, wordsMark, item, body, quantity]);

  return {
    isReady: Boolean(scene && mark && lettering && wordsMark),
    hasFailed,
    turn: (angle: number) => scene?.turn(angle),
  };
}
