import type { Metadata } from "next";
import { currentPrices } from "@/components/sites/tabyldy/data/price-list";
import { PricesPage } from "@/components/sites/tabyldy/orders/prices-page";
import { SignInPage } from "@/components/sites/tabyldy/orders/sign-in-page";
import { isStoreReady } from "@/lib/database";
import { isSignedIn, isSignInReady } from "@/lib/orders/session";
import { loadPrices } from "@/lib/prices/load-prices";

export const metadata: Metadata = {
  title: "Цены · Magic Puzzle",
  robots: { index: false, follow: false },
};

export default async function Page() {
  if (!(await isSignedIn())) return <SignInPage ready={isSignInReady()} />;
  await loadPrices();
  return <PricesPage prices={isStoreReady() ? currentPrices() : null} />;
}
