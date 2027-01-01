"use client";

import { useCallback, useSyncExternalStore } from "react";

/** Answers the visitor gives once (name, person, date, occasion) and every section reuses. */
const KEYS = {
  name: "tabyldy.name",
  who: "tabyldy.who",
  by: "tabyldy.by",
  when: "tabyldy.when",
} as const;

type AnswerKey = keyof typeof KEYS;

export const NAME_MAX = 14;
export const SAMPLE_NAME = "Айгерим";

const clean: Record<AnswerKey, (value: string) => string> = {
  name: (value) => value.replace(/\s+/g, " ").replace(/^\s/, "").slice(0, NAME_MAX),
  who: (value) => value.slice(0, 20),
  by: (value) => (/^\d{4}-\d{2}-\d{2}$/.test(value) ? value : ""),
  when: (value) => value.slice(0, 20),
};

const cache = new Map<string, string>();
const listeners = new Set<() => void>();

function read(key: string) {
  const cached = cache.get(key);
  if (cached !== undefined) return cached;
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function write(key: string, value: string) {
  try {
    if (value) window.localStorage.setItem(key, value);
    else window.localStorage.removeItem(key);
  } catch {
    // Private mode: the answer still lives in the cache for this visit.
  }
  cache.set(key, value);
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key && !event.key.startsWith("tabyldy.")) return;
    cache.clear();
    notify();
  };
  listeners.add(notify);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", onStorage);
  };
}

const emptyOnServer = () => "";

export function useAnswer(answer: AnswerKey): [string, (value: string) => void] {
  const key = KEYS[answer];
  const value = useSyncExternalStore(subscribe, () => read(key), emptyOnServer);
  const set = useCallback((next: string) => write(key, clean[answer](next)), [answer, key]);
  return [value, set];
}

export const clearAnswers = () => Object.values(KEYS).forEach((key) => write(key, ""));
