const WINDOW_MS = 10 * 60_000;

/** Times of the latest attempts by name. Each copy of the server counts its own. */
const attempts = new Map<string, number[]>();

/** Counts an attempt; true when there were more than `max` of them in ten minutes. */
export function isOverLimit(name: string, max: number) {
  const since = Date.now() - WINDOW_MS;
  for (const [key, times] of attempts) {
    if (times[times.length - 1] < since) attempts.delete(key);
  }
  const recent = (attempts.get(name) ?? []).filter((time) => time >= since);
  if (recent.length >= max) return true;
  attempts.set(name, [...recent, Date.now()]);
  return false;
}

/** The visitor's address as the hosting saw it: a proxy adds it to the end, after anything the visitor sent. */
export const addressOf = (headers: Headers) =>
  headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";
