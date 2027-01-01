import Link from "next/link";
import { signOut } from "@/app/zayavki/actions";
import { cn } from "@/lib/utils";
import { type SavedOrder, SHOWN_AT_ONCE } from "@/lib/orders/order-store";
import type { OrderStatus } from "@/lib/orders/statuses";
import { Logo } from "../logo";
import { OrderCard } from "./order-card";

type Shown = OrderStatus | "все";

const TABS: { shown: Shown; label: string; empty: string }[] = [
  { shown: "новая", label: "Новые", empty: "Новых заявок нет." },
  { shown: "в работе", label: "В работе", empty: "В работе ничего нет." },
  { shown: "готово", label: "Готово", empty: "Готовых заказов пока нет." },
  { shown: "все", label: "Все", empty: "Заявок пока нет." },
];

interface OrdersPageProps {
  /** Newest first; null when the site has no key of the database. */
  orders: SavedOrder[] | null;
  shown: Shown;
}

export function OrdersPage({ orders, shown }: OrdersPageProps) {
  const inTab = (tab: Shown) => (orders ?? []).filter(({ status }) => tab === "все" || status === tab);
  const visible = inTab(shown);
  return (
    <main className="wrap grid flex-1 content-start gap-8 py-8 md:py-12">
      <header className="flex items-center justify-between gap-4">
        <Link href="/" aria-label="На сайт">
          <Logo className="text-[1.125rem]" />
        </Link>
        <form action={signOut}>
          <button type="submit" className="link small">
            Выйти
          </button>
        </form>
      </header>
      <h1 className="t-2 m-0">Заявки</h1>
      {orders ? (
        <>
          <nav className="chips" aria-label="Статус">
            {TABS.map((tab) => (
              <Link
                key={tab.shown}
                href={{ pathname: "/zayavki", query: { status: tab.shown } }}
                className={cn("chip", tab.shown === shown && "is-on")}
                aria-current={tab.shown === shown ? "page" : undefined}
              >
                {tab.label}
                <span className="num">{inTab(tab.shown).length}</span>
              </Link>
            ))}
          </nav>
          {visible.length === 0 && (
            <p className="m-0 text-ink-2">{TABS.find((tab) => tab.shown === shown)?.empty}</p>
          )}
          <div className="grid max-w-4xl gap-5">
            {visible.map((order) => (
              <OrderCard key={order.number} order={order} />
            ))}
          </div>
          <p className="micro m-0">
            {orders.length === SHOWN_AT_ONCE && `Показаны последние ${SHOWN_AT_ONCE} заявок. `}
            Заявки стираются через 90 дней.
          </p>
        </>
      ) : (
        <p className="m-0 text-ink-2">База заявок не подключена: сайт не нашёл ключ Firebase.</p>
      )}
    </main>
  );
}
