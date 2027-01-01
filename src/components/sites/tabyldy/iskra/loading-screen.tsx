"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { SoundHint } from "./sound-hint";

const LINES: [from: number, text: string][] = [
  [0, "{name}, подожди.\nСейчас всё будет."],
  [16, "Подарок большой.\nНесём вдвоём."],
  [34, "Нет, втроём.\nОн правда большой."],
  [52, "Почти загрузилось."],
  [68, "Ну вот, уже совсем почти."],
  [82, "Ещё чуть-чуть.\nОбещаем."],
  [93, "Всё-всё.\nПоследний процент."],
  [99, "99. Да, всегда на нём."],
  [100, "Готово!"],
];
const BULBS = 12;
const BULB_COLORS = ["#ffc24d", "#ff6a3d", "#5cb8ff", "#4fe0a0"];

const COUNT_MS = 7600;
/** How long the counter stays at 99 at least, and at most when the scene is still loading. */
const LAST_PERCENT_MS = 1300;
const GIVE_UP_MS = 16000;

/** Quick at first, slower near the end. */
function percentAt(ms: number) {
  const share = Math.min(ms / COUNT_MS, 1);
  const shown = share < 0.7 ? 1.18 * share : 0.826 + (share - 0.7) * 0.56;
  return Math.min(Math.floor(100 * shown), 99);
}

interface LoadingScreenProps {
  name: string;
  /** The mountain is on the screen behind. */
  isReady: boolean;
  onEnd: () => void;
}

/** Counts to 99 whatever happens and waits there for the scene. */
export function LoadingScreen({ name, isReady, onEnd }: LoadingScreenProps) {
  const [percent, setPercent] = useState(0);
  const [isLeaving, setIsLeaving] = useState(false);
  const canFinish = useEffectEvent((ms: number) => isReady || ms > GIVE_UP_MS);
  const finish = useEffectEvent(onEnd);

  useEffect(() => {
    const start = performance.now();
    let stuckSince = 0;
    const timers: number[] = [];
    const counter = window.setInterval(() => {
      const now = performance.now();
      const next = percentAt(now - start);
      setPercent(next);
      if (next < 99) return;
      stuckSince ||= now;
      if (now - stuckSince < LAST_PERCENT_MS || !canFinish(now - start)) return;
      window.clearInterval(counter);
      setPercent(100);
      timers.push(
        window.setTimeout(() => setIsLeaving(true), 800),
        window.setTimeout(() => finish(), 1300),
      );
    }, 60);
    return () => {
      window.clearInterval(counter);
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  const line = LINES.findLast(([from]) => percent >= from)?.[1] ?? "";
  return (
    <div
      className="dar-load"
      data-out={isLeaving || undefined}
      role="progressbar"
      aria-label="Загрузка подарка"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <p className="dar-brand">Magic Puzzle</p>
      <div>
        <p className="dar-load-n" data-full={percent === 100 || undefined}>
          {percent}
          <small>%</small>
        </p>
        <p key={line} className="dar-load-say">
          {line.replace("{name}", name)}
        </p>
      </div>
      <SoundHint />
      <div className="dar-load-bulbs" aria-hidden>
        {Array.from({ length: BULBS }, (_, i) => (
          <i
            key={i}
            data-on={i < (percent / 100) * BULBS || undefined}
            style={
              {
                "--c": BULB_COLORS[i % BULB_COLORS.length],
                "--dip": `${(22 * Math.sin((Math.PI * (i + 0.5)) / BULBS)).toFixed(2)}px`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
