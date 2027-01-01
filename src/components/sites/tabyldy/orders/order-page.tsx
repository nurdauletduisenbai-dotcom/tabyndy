import Link from "next/link";
import type { SavedOrder } from "@/lib/orders/order-store";
import { OrderCard } from "./order-card";
import { OrdersFrame } from "./orders-frame";

/** One order by its own address; `order` is null when it is not in the database. */
export function OrderPage({ order }: { order: SavedOrder | null }) {
  return (
    <OrdersFrame>
      <div className="grid gap-4">
        <Link href="/zayavki" className="link small justify-self-start">
          Все заявки
        </Link>
        <h1 className="t-2 m-0">Заявка</h1>
      </div>
      <div className="max-w-4xl">
        {order ? (
          <OrderCard order={order} />
        ) : (
          <p className="m-0 text-ink-2">Такой заявки нет. Заявки стираются через 90 дней.</p>
        )}
      </div>
    </OrdersFrame>
  );
}
