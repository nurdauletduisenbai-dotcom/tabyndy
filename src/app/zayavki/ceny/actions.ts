"use server";

import { revalidatePath } from "next/cache";
import { checkPrice } from "@/components/sites/tabyldy/data/price-list";
import { isPriceKey, type Prices } from "@/components/sites/tabyldy/data/prices";
import { isSignedIn } from "@/lib/orders/session";
import { saveChangedPrices } from "@/lib/prices/price-store";

export interface SaveResult {
  ok: boolean;
  message: string;
}

/** Saves the prices the owner edited, all of them or none, and has every page made anew. */
export async function savePrices(edited: Record<string, string>): Promise<SaveResult> {
  if (!(await isSignedIn())) return { ok: false, message: "Вход закончился. Обновите страницу и войдите снова." };
  const prices: Partial<Prices> = {};
  for (const [key, typed] of Object.entries(edited)) {
    const checked = checkPrice(key, String(typed));
    if (!isPriceKey(key) || "error" in checked) return { ok: false, message: "Проверьте цены и сохраните снова." };
    prices[key] = checked.price;
  }
  try {
    await saveChangedPrices(prices);
  } catch (error) {
    console.error("The prices were not saved:", error);
    return { ok: false, message: "Не сохранилось: база не ответила. Попробуйте ещё раз." };
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Сохранено. На сайте уже новые цены." };
}
