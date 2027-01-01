"use client";

import { useSyncExternalStore } from "react";

const KEY = "tabyldy.nostat";

function isOff() {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

function subscribe(notify: () => void) {
  window.addEventListener(KEY, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(KEY, notify);
    window.removeEventListener("storage", notify);
  };
}

function setOff(off: boolean) {
  try {
    if (off) window.localStorage.setItem(KEY, "1");
    else window.localStorage.removeItem(KEY);
  } catch {
    // Private mode: there is nowhere to keep the choice.
  }
  window.dispatchEvent(new Event(KEY));
}

/** Remembers that the visitor opted out of analytics. This copy has no counters to switch off. */
export function StatSwitch() {
  const off = useSyncExternalStore(subscribe, isOff, () => false);
  return (
    <button type="button" className="btn btn-2" aria-pressed={off} onClick={() => setOff(!off)}>
      {off ? "Вас не считаем. Включить снова" : "Не считать меня"}
    </button>
  );
}
