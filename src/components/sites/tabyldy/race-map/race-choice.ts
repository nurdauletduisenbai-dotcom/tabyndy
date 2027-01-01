"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_RACE, races, type RaceStyleId, raceStyles } from "../data/races";
import { formatTypedTime } from "../lib/finish-time";

const PAGE = "/beg";
export const BUILDER_ID = "sobrat";

export interface RaceChoice {
  race: string;
  style: RaceStyleId;
  /** Finish time as typed; empty until the visitor fills it in. */
  time: string;
}

const FIELDS = ["race", "style", "time"] as const;
const initial: RaceChoice = { race: DEFAULT_RACE, style: "route", time: "" };

/** Used when the address says nothing. */
let current = initial;
const listeners = new Set<() => void>();

/** The choice lives in the address, so the builder and the calendar agree and the page can be shared. */
function read(): RaceChoice {
  const params = new URLSearchParams(window.location.search);
  if (window.location.pathname !== PAGE || !FIELDS.some((field) => params.has(field))) return current;
  return {
    race: races.find(({ slug }) => slug === params.get("race"))?.slug ?? initial.race,
    style: raceStyles.find(({ id }) => id === params.get("style"))?.id ?? initial.style,
    time: formatTypedTime(params.get("time") ?? ""),
  };
}

const serialize = ({ race, style, time }: RaceChoice) => [race, style, time].join("|");

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("popstate", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("popstate", notify);
  };
}

export function useRaceChoice(): RaceChoice {
  const [race, style, time] = useSyncExternalStore(
    subscribe,
    () => serialize(read()),
    () => serialize(initial),
  ).split("|");
  return { race, style: style as RaceStyleId, time };
}

export function chooseRace(change: Partial<RaceChoice>) {
  current = { ...read(), ...change };
  const url = new URL(window.location.href);
  for (const field of FIELDS) {
    if (current[field]) url.searchParams.set(field, current[field]);
    else url.searchParams.delete(field);
  }
  url.search = url.search.replace(/%3A/gi, ":");
  window.history.replaceState(window.history.state, "", url);
  listeners.forEach((notify) => notify());
}

export function scrollToBuilder() {
  const builder = document.getElementById(BUILDER_ID);
  if (!builder) return;
  builder.focus({ preventScroll: true });
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  builder.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
}
