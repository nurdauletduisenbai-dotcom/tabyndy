import type { LonLat } from "../data/peaks";

/** A recorded route from the visitor's file. */
export interface Track {
  name: string;
  points: LonLat[];
  /** Recorded heights, where the file has them. */
  heights: (number | null)[];
  km: number;
}

const NOISE_M = 5;

/** Metres in one degree of longitude and latitude at this latitude. */
export const metresPerDegree = (lat: number): [lon: number, lat: number] => [
  111320 * Math.cos((lat * Math.PI) / 180),
  110540,
];

export function distanceM(a: LonLat, b: LonLat) {
  const [perLon, perLat] = metresPerDegree((a[1] + b[1]) / 2);
  return Math.hypot((a[0] - b[0]) * perLon, (a[1] - b[1]) * perLat);
}

export const lengthKm = (points: LonLat[]) =>
  points.reduce((sum, point, i) => (i ? sum + distanceM(points[i - 1], point) / 1000 : 0), 0);

interface TrackPoint {
  point: LonLat;
  height: number;
}

const numberIn = (element: Element | undefined) =>
  element?.textContent ? Number(element.textContent) : Number.NaN;

/** Reads GPX tracks and routes, TCX workouts and KML lines. Throws when there is no route inside. */
export function parseTrack(text: string): Track {
  const file = new DOMParser().parseFromString(text, "application/xml");
  const all = (tag: string, within: Document | Element = file) =>
    Array.from(within.getElementsByTagNameNS("*", tag));

  const fromGpx = (element: Element): TrackPoint => ({
    point: [Number(element.getAttribute("lon")), Number(element.getAttribute("lat"))],
    height: numberIn(all("ele", element)[0]),
  });
  const fromTcx = (element: Element): TrackPoint => ({
    point: [
      numberIn(all("LongitudeDegrees", element)[0]),
      numberIn(all("LatitudeDegrees", element)[0]),
    ],
    height: numberIn(all("AltitudeMeters", element)[0]),
  });
  const fromKml = (line: Element): TrackPoint[] =>
    (all("coordinates", line)[0]?.textContent ?? "")
      .trim()
      .split(/\s+/)
      .map((triple) => {
        const [lon, lat, height = Number.NaN] = triple.split(",").map(Number);
        return { point: [lon, lat], height };
      });

  let points: TrackPoint[] = [];
  if (all("trkpt").length) points = all("trkpt").map(fromGpx);
  else if (all("rtept").length) points = all("rtept").map(fromGpx);
  else if (all("Trackpoint").length) points = all("Trackpoint").map(fromTcx);
  else points = all("LineString").flatMap(fromKml);

  points = points.filter(
    ({ point: [lon, lat] }) =>
      Number.isFinite(lon) && Number.isFinite(lat) && Math.abs(lat) < 84 && (lon !== 0 || lat !== 0),
  );
  if (points.length < 2) throw new Error("No route in the file");

  const track = all("trk")[0] ?? all("rte")[0];
  const name = Array.from(track?.children ?? []).find(({ localName }) => localName === "name");
  const line = points.map(({ point }) => point);
  return {
    name: name?.textContent?.trim() ?? "",
    points: line,
    heights: points.map(({ height }) => (Number.isFinite(height) ? height : null)),
    km: lengthKm(line),
  };
}

export const highestIndex = (heights: (number | null)[]) =>
  heights.reduce<number>((best, height, i) => ((height ?? -1e9) > (heights[best] ?? -1e9) ? i : best), 0);

/** Metres climbed along the route, leaving out the jitter of the recording. */
export function climbOf(heights: number[]) {
  const smooth = heights.map((_, i) => {
    const window = heights.slice(Math.max(0, i - 2), i + 3);
    return window.reduce((sum, height) => sum + height, 0) / window.length;
  });
  let climbed = 0;
  let level = smooth[0];
  for (const height of smooth) {
    if (height > level + NOISE_M) {
      climbed += height - level;
      level = height;
    } else if (height < level) {
      level = height;
    }
  }
  return 10 * Math.round(climbed / 10);
}
