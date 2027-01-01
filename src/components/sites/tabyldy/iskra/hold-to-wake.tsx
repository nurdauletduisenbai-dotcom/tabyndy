"use client";

import { useEffect, useRef, useState } from "react";

export const HOLD_MS = 2700;
/** A second try, or a finger lifted this late, is good enough. */
const ENOUGH_MS = 1620;
const TREMBLE_MS = 220;

interface HoldToWakeProps {
  mountain: string;
  /** Wakes at the first touch, for people who prefer reduced motion. */
  isInstant: boolean;
  onPress: () => void;
  /** Called again and again while the finger is down. */
  onTremble: () => void;
  onLetGo: () => void;
  onAwake: (wasHeld: boolean) => void;
}

/** The mountain sleeps under the clouds until it is pressed for almost three seconds. */
export function HoldToWake({ mountain, isInstant, onPress, onTremble, onLetGo, onAwake }: HoldToWakeProps) {
  const [isHeld, setIsHeld] = useState(false);
  const [letGoEarly, setLetGoEarly] = useState(false);
  const press = useRef({ timer: 0, tremble: 0, tries: 0, since: 0, isDown: false });

  const stopTimers = () => {
    window.clearTimeout(press.current.timer);
    window.clearInterval(press.current.tremble);
    press.current.timer = 0;
  };
  useEffect(() => {
    const { current } = press;
    return () => {
      window.clearTimeout(current.timer);
      window.clearInterval(current.tremble);
    };
  }, []);

  const start = () => {
    const { current } = press;
    current.isDown = true;
    if (current.timer) return;
    if (isInstant) return onAwake(false);
    current.since = performance.now();
    current.tries++;
    setIsHeld(true);
    setLetGoEarly(false);
    onPress();
    current.tremble = window.setInterval(onTremble, TREMBLE_MS);
    current.timer = window.setTimeout(() => {
      stopTimers();
      onAwake(true);
    }, HOLD_MS);
  };

  const release = () => {
    const { current } = press;
    if (!current.isDown) return;
    current.isDown = false;
    if (!current.timer || current.tries > 1 || performance.now() - current.since > ENOUGH_MS) return;
    stopTimers();
    setIsHeld(false);
    setLetGoEarly(true);
    onLetGo();
  };

  return (
    <div
      className="dar-hello"
      data-hold={isHeld || undefined}
      onPointerDown={(event) => {
        if (!(event.target as Element).closest("button")) start();
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
      onContextMenu={(event) => event.preventDefault()}
    >
      <h1 className="dar-title dar-asleep">
        <strong>{mountain}</strong>
        <em>пока спит под облаками. Разбуди.</em>
      </h1>
      <div className="dar-ring">
        <i />
        <i />
        <svg viewBox="0 0 100 100" aria-hidden>
          <circle cx="50" cy="50" r="46" pathLength="1" style={{ "--hold": `${HOLD_MS}ms` } as React.CSSProperties} />
        </svg>
        <p>{letGoEarly ? "Держи, не отпускай" : "Прижми палец к горе. И не отпускай."}</p>
      </div>
      <button type="button" className="sr-only" onClick={() => onAwake(false)}>
        Разбудить гору
      </button>
    </div>
  );
}
