import type { Pick } from "../gora/pick";
import { highestIndex, parseTrack } from "../gora/track";
import { nearestPeak } from "./peak-list";

const MAX_FILE_BYTES = 25e6;

/** File types a route may come in. */
export const ROUTE_FILES = ".gpx,.tcx,.kml,application/gpx+xml";

/** Reads a recorded route and names it after the peak it climbs. Throws when the file has no route. */
export async function readRoute(file: File): Promise<Pick> {
  if (file.size > MAX_FILE_BYTES) throw new Error("The file is too large");
  const track = parseTrack(await file.text());
  const near = await nearestPeak(...track.points[highestIndex(track.heights)]);
  return { kind: "track", track, file, near };
}
