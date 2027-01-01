import { distanceM } from "../gora/track";

/** Name, latitude, longitude, height and another name. */
type PeakRow = [name: string, lat: number, lon: number, ele: number, alias?: string];

export interface ListedPeak {
  name: string;
  lat: number;
  lon: number;
  ele: number;
  /** Words to search in. */
  words: string;
}

const COMMON_WORDS = new Set(["пик", "гора", "вершина", "шыңы"]);
const MAX_FOUND = 6;
export const MIN_QUERY = 2;
/** A route belongs to a peak when its highest point is this close, in metres. */
const NEAR_M = 250;

/** "Пик Абая" and "абая" look for the same thing. */
export const searchWords = (text: string) =>
  text
    .toLowerCase()
    .replace(/ё/g, "е")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word && !COMMON_WORDS.has(word))
    .join(" ");

let list: Promise<ListedPeak[]> | null = null;

/** Famous peaks and the peaks of Kazakhstan, downloaded when the search is first used. */
export function loadPeaks(): Promise<ListedPeak[]> {
  list ??= fetch("/sites/tabyldy/gora/peaks.json")
    .then((response) => {
      if (!response.ok) throw new Error(`Peaks: HTTP ${response.status}`);
      return response.json() as Promise<{ f: PeakRow[]; k: PeakRow[] }>;
    })
    .then(({ f: famous, k: kazakh }) =>
      [...famous, ...kazakh].map(([name, lat, lon, ele, alias]) => ({
        name,
        lat,
        lon,
        ele,
        words: searchWords(`${name} ${alias ?? ""}`),
      })),
    )
    .catch((error: unknown) => {
      list = null;
      throw error;
    });
  return list;
}

/** Names that start with the query come first. */
export function findPeaks(peaks: ListedPeak[], query: string) {
  if (query.length < MIN_QUERY) return [];
  return peaks
    .filter(({ words }) => words.includes(query))
    .sort((a, b) => Number(b.words.startsWith(query)) - Number(a.words.startsWith(query)))
    .slice(0, MAX_FOUND);
}

export async function nearestPeak(lon: number, lat: number): Promise<ListedPeak | undefined> {
  const peaks = await loadPeaks().catch(() => []);
  let nearest: ListedPeak | undefined;
  let shortest = NEAR_M;
  for (const peak of peaks) {
    const distance = distanceM([lon, lat], [peak.lon, peak.lat]);
    if (distance >= shortest) continue;
    shortest = distance;
    nearest = peak;
  }
  return nearest;
}
