import type { Metadata } from "next";
import { OrdersPage } from "@/components/sites/tabyldy/orders/orders-page";
import { SignInPage } from "@/components/sites/tabyldy/orders/sign-in-page";
import { isStoreReady } from "@/lib/database";
import { listOrders } from "@/lib/orders/order-store";
import { isSignedIn, isSignInReady } from "@/lib/orders/session";
import { isOrderStatus } from "@/lib/orders/statuses";

export const metadata: Metadata = {
  title: "Заявки · Magic Puzzle",
  robots: { index: false, follow: false },
};

export default async function Page({ searchParams }: PageProps<"/zayavki">) {
  if (!(await isSignedIn())) return <SignInPage ready={isSignInReady()} />;
  const { status } = await searchParams;
  const shown = status === "все" || isOrderStatus(status) ? status : "новая";
  return <OrdersPage orders={isStoreReady() ? await listOrders() : null} shown={shown} />;
}
