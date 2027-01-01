import type { Prices } from "../data/prices";
import { OrdersFrame } from "./orders-frame";
import { PriceForm } from "./price-form";

/** `prices` is null when the site has no key of the database. */
export function PricesPage({ prices }: { prices: Prices | null }) {
  return (
    <OrdersFrame current="prices">
      <div className="grid gap-3">
        <h1 className="t-2 m-0">Цены</h1>
        <p className="m-0 max-w-[60ch] text-ink-2">
          Поменяйте цену и нажмите «Сохранить». Она сразу обновится в карточках, текстах и форме заказа.
        </p>
      </div>
      {prices ? (
        <PriceForm prices={prices} />
      ) : (
        <p className="m-0 text-ink-2">Менять цены пока нельзя: сайт не нашёл ключ Firebase.</p>
      )}
    </OrdersFrame>
  );
}
