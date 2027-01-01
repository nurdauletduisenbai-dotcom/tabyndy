import { createHmac } from "node:crypto";

const TRIES = 20;
const PAUSE_MS = 500;

export function refreshSecret() {
  const key = process.env.ORDERS_PASSWORD;
  return key ? createHmac("sha256", key).update("refresh").digest("hex") : null;
}

/**
 * The pages in the build hold the prices and the site address of the day it was made. A server that
 * starts from that build asks itself to make them anew, so that nobody sees an old price.
 * Vercel builds the pages with each deployment and keeps them itself.
 */
export async function refreshPages() {
  const secret = refreshSecret();
  if (process.env.NODE_ENV !== "production" || process.env.VERCEL || !secret) return;
  const host = process.env.HOSTNAME === "0.0.0.0" || !process.env.HOSTNAME ? "127.0.0.1" : process.env.HOSTNAME;
  const address = `http://${host}:${process.env.PORT ?? 3000}/api/refresh`;
  for (let attempt = 0; attempt < TRIES; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
    const answer = await fetch(address, { method: "POST", headers: { "x-refresh-secret": secret } }).catch(
      () => null,
    );
    if (answer?.ok) return;
  }
  console.error("The pages were not made anew after the start: they may show the prices of the build");
}
