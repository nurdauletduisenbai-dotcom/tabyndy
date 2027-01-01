/** Finish times as people type them: "3:58:12", "54:12". */

export const TIME_ERROR = "Проверьте время или оставьте поле пустым, впишем позже.";

const FASTEST_S_PER_KM = 120;
const SLOWEST_S_PER_KM = 1500;

/** Seconds in "54:12" or "3:58:12"; null when it is not a time. */
function toSeconds(time: string): number | null {
  const match = time.trim().match(/^(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?$/);
  if (!match) return null;
  const [first, second, third] = match.slice(1).map((part) => (part === undefined ? null : Number(part)));
  if (first === null || second === null || second > 59 || (third ?? 0) > 59) return null;
  return (third === null ? 60 * first + second : 3600 * first + 60 * second + third) || null;
}

/** Puts the colons in while digits are typed: "35812" → "3:58:12". */
export function formatTypedTime(value: string) {
  const digits = value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 6);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, -2)}:${digits.slice(-2)}`;
  return `${digits.slice(0, -4)}:${digits.slice(-4, -2)}:${digits.slice(-2)}`;
}

export type TimeCheck = "empty" | "bad" | "fast" | "slow" | "ok";

/** Whether the time can be a finish at this distance. */
export function checkTime(time: string, km: number): TimeCheck {
  if (!time.trim()) return "empty";
  const seconds = toSeconds(time);
  if (!seconds) return "bad";
  if (seconds / km < FASTEST_S_PER_KM) return "fast";
  return seconds / km > SLOWEST_S_PER_KM ? "slow" : "ok";
}

/** "54:12" over 10 km → "5:25"; empty when the time is not clear. */
export function formatPace(time: string, km: number) {
  const seconds = toSeconds(time);
  if (!seconds || !km) return "";
  const perKm = Math.round(seconds / km);
  return `${Math.floor(perKm / 60)}:${String(perKm % 60).padStart(2, "0")}`;
}

/** The finish time in an order: what is missing or doubtful is settled in the chat. */
export function describeTime(time: string, check: TimeCheck) {
  if (check === "ok") return time;
  if (check === "empty" || check === "bad") return "впишем с вашего результата";
  return `${time}, дистанцию уточним`;
}
