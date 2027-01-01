import { createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { isSame } from "./compare";

const COOKIE = "orders-session";
/** The cookie goes only to the orders page and the files under it. */
const PATH = "/zayavki";
const DAYS = 30;
/** The count of attempts only slows guessing down, so a short password is not accepted at all. */
const MIN_LENGTH = 12;

function password() {
  const value = process.env.ORDERS_PASSWORD ?? "";
  return value.length >= MIN_LENGTH ? value : null;
}

/** The password is the key: a new password ends every session. */
const sign = (until: string, key: string) =>
  createHmac("sha256", key).update(`orders:${until}`).digest("base64url");

export const isSignInReady = () => password() !== null;

export function isPasswordRight(attempt: string) {
  const right = password();
  return right !== null && isSame(attempt, right);
}

export async function isSignedIn() {
  const key = password();
  const [until, signature] = (await cookies()).get(COOKIE)?.value.split(".") ?? [];
  if (!key || !until || !signature) return false;
  return isSame(signature, sign(until, key)) && Number(until) > Date.now();
}

export async function startSession() {
  const key = password();
  if (!key) return;
  const until = String(Date.now() + DAYS * 86_400_000);
  (await cookies()).set(COOKIE, `${until}.${sign(until, key)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // Not "strict": the page is also opened from a link in Telegram.
    sameSite: "lax",
    path: PATH,
    maxAge: DAYS * 86_400,
  });
}

export async function endSession() {
  (await cookies()).delete({ name: COOKIE, path: PATH });
}
