import { createHash, timingSafeEqual } from "node:crypto";

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Compares secrets in the same time whatever their difference is. */
export const isSame = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));
