import { type Peak, peaks } from "../data/peaks";
import type { Track } from "./track";

/** The mountain to print: one of the prepared six, any peak from the list, or a visitor's route. */
export type Pick =
  | { kind: "place"; place: Peak }
  | { kind: "peak"; name: string; lat: number; lon: number; ele: number }
  | { kind: "track"; track: Track; file: File; near?: { name: string; ele: number } };

export type Height = "normal" | "tall" | "big";
export type Stone = "grey" | "black";

/** What we learned about a visitor's route once the relief was built. */
export interface RouteFacts {
  top: number;
  km: number;
  climb: number;
}

export const FIRST_LINE_MAX = 26;
export const SECOND_LINE_MAX = 40;
const OWN_ROUTE = "Ваш маршрут";

export function pickKey(pick: Pick) {
  if (pick.kind === "place") return pick.place.id;
  if (pick.kind === "peak") return `${pick.lat},${pick.lon}`;
  return `${pick.file.name}:${pick.file.size}:${pick.file.lastModified}`;
}

export function pickName(pick: Pick) {
  if (pick.kind === "place") return pick.place.name;
  if (pick.kind === "peak") return pick.name;
  return pick.near?.name ?? OWN_ROUTE;
}

export const hasRoute = (pick: Pick) =>
  pick.kind === "track" || (pick.kind === "place" && !!pick.place.route);

const isLatin = (text: string) => !/[^\u0000-\u024F·–]/.test(text);

/** Two lines suggested for the front wall: the name, then height, distance and climb. */
export function engravingFor(pick: Pick, facts: RouteFacts | null, withRoute = true): [string, string] {
  if (pick.kind === "place") {
    const { l1, ele, km } = pick.place;
    return [l1, `${ele} m${withRoute && km ? ` · ${km} km` : ""}`];
  }
  if (pick.kind === "peak") return [pick.name.toUpperCase().slice(0, FIRST_LINE_MAX), `${pick.ele} м`];

  const title = (pick.near?.name || pick.track.name || OWN_ROUTE).toUpperCase().slice(0, FIRST_LINE_MAX);
  if (!facts) return [title, ""];
  const latin = isLatin(title);
  const [metre, kilometre] = latin ? ["m", "km"] : ["м", "км"];
  const top = `${pick.near?.ele ?? facts.top} ${metre}`;
  if (!withRoute) return [title, top];
  const km = latin ? facts.km.toFixed(1) : facts.km.toFixed(1).replace(".", ",");
  const climb = facts.climb ? ` · +${facts.climb} ${metre}` : "";
  return [title, `${top} · ${km} ${kilometre}${climb}`];
}

/** Everything chosen for the stone. */
export interface StoneSetup {
  pick: Pick;
  height: Height;
  /** The 15 × 15 cm size; the preview shows the small one. */
  isMiddle: boolean;
  stone: Stone;
  route: boolean;
  /** Typed lines; null while the suggested ones are used. */
  line1: string | null;
  line2: string | null;
}

const isHeight = (value: string | null): value is Height =>
  value === "normal" || value === "tall" || value === "big";

/** Reads a shared link: `g` or `p` for the mountain, `v` size, `s` stone, `r` route, `t1` and `t2` lines. */
export function parseSetup(search: string): StoneSetup {
  const params = new URLSearchParams(search);
  let pick: Pick = { kind: "place", place: peaks[0] };
  const place = peaks.find(({ id }) => id === params.get("g"));
  if (place) pick = { kind: "place", place };
  const peak = params.get("p")?.match(/^(-?[\d.]+),(-?[\d.]+),(\d+),(.{1,40})$/);
  if (peak) {
    const [lat, lon, ele] = peak.slice(1, 4).map(Number);
    if (Math.abs(lat) < 84 && Math.abs(lon) <= 180) pick = { kind: "peak", lat, lon, ele, name: peak[4] };
  }

  const size = params.get("v");
  // Older links had no size and meant the taller version.
  const isOldLink = size !== "s15" && ["p", "s", "r", "t1", "t2"].some((name) => params.has(name));
  let height: Height = isOldLink ? "tall" : "normal";
  if (isHeight(size)) height = size;
  return {
    pick,
    height,
    isMiddle: size === "s15",
    stone: params.get("s") === "black" ? "black" : "grey",
    route: params.get("r") !== "0",
    line1: params.get("t1")?.slice(0, FIRST_LINE_MAX) ?? null,
    line2: params.get("t2")?.slice(0, SECOND_LINE_MAX) ?? null,
  };
}

/** The other way round. A route from a file cannot be put into a link. */
export function setupSearch({ pick, height, isMiddle, stone, route, line1, line2 }: StoneSetup) {
  if (pick.kind === "track") return null;
  const params = new URLSearchParams();
  if (pick.kind === "place") params.set("g", pick.place.id);
  else params.set("p", [pick.lat, pick.lon, pick.ele, pick.name].join(","));
  params.set("v", isMiddle ? "s15" : height);
  if (stone !== "grey") params.set("s", stone);
  if (!route && hasRoute(pick)) params.set("r", "0");
  if (line1 !== null) params.set("t1", line1);
  if (line2 !== null) params.set("t2", line2);
  return params.toString();
}
