import { isPriceKey, type PriceKey, type Prices, startingPrices } from "@/components/sites/tabyldy/data/prices";
import { connect } from "../database";

const settings = () => connect().collection("settings").doc("prices");

/** Only known prices with a sound value: the document can be edited by hand in the Firebase console. */
function toPrices(saved: unknown) {
  const prices: Partial<Prices> = {};
  for (const [key, value] of Object.entries(saved ?? {})) {
    if (isPriceKey(key) && Number.isSafeInteger(value) && value >= 0) prices[key] = value;
  }
  return prices;
}

/** The prices that differ from the starting ones. */
export const readChangedPrices = async () => toPrices((await settings().get()).data()?.changed);

export async function saveChangedPrices(edited: Partial<Prices>) {
  await connect().runTransaction(async (transaction) => {
    const changed = { ...toPrices((await transaction.get(settings())).data()?.changed), ...edited };
    for (const key of Object.keys(changed) as PriceKey[]) {
      if (changed[key] === startingPrices[key]) delete changed[key];
    }
    transaction.set(settings(), { changed });
  });
}
