import type { Metadata } from "next";
import { OrderPage } from "@/components/sites/tabyldy/orders/order-page";
import { SignInPage } from "@/components/sites/tabyldy/orders/sign-in-page";
import { isStoreReady } from "@/lib/database";
import { getOrder } from "@/lib/orders/order-store";
import { isSignedIn, isSignInReady } from "@/lib/orders/session";
import { isOrderNumber } from "@/lib/orders/statuses";

export const metadata: Metadata = {
  title: "Заявка · Magic Puzzle",
  robots: { index: false, follow: false },
};

export default async function Page({ params }: PageProps<"/zayavki/[number]">) {
  if (!(await isSignedIn())) return <SignInPage ready={isSignInReady()} />;
  const { number } = await params;
  return <OrderPage order={isOrderNumber(number) && isStoreReady() ? await getOrder(number) : null} />;
}
