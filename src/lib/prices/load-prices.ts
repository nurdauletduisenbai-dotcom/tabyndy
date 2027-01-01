import { cache } from "react";
import { applyPrices, type Prices } from "@/components/sites/tabyldy/data/prices";
import { isStoreReady } from "../database";
import { readChangedPrices } from "./price-store";

const WAIT_MS = 10_000;

async function read(): Promise<Partial<Prices>> {
  if (!isStoreReady()) return {};
  let timer: NodeJS.Timeout | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("The prices did not come from the database in time")), WAIT_MS);
  });
  try {
    return await Promise.race([readChangedPrices(), late]);
  } catch (error) {
    // The live site keeps showing the page it already has rather than one with outdated prices.
    if (process.env.NODE_ENV === "production") throw error;
    console.error("Starting prices are shown:", error);
    return {};
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Puts the owner's prices in force for this page. Each page with prices waits for it before it
 * renders, because a page does not wait for its layout. Returns the prices changed by the owner.
 */
export const loadPrices = cache(async () => {
  const changed = await read();
  applyPrices(changed);
  return changed;
});
