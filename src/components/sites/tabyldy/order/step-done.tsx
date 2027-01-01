import { FoundMark } from "../found-mark";
import { whatsappWith } from "../lib/links";
import type { Order } from "./order-draft";

export interface Receipt {
  id: string;
  /** The order was accepted by a test address and not passed on to anyone. */
  trial: boolean;
  /** Names of the files that were too big to go with the order. */
  unsent: string[];
}

function nextSteps({ isCertificate, customDetail, forMountain }: Order) {
  if (!isCertificate) return "Сначала превью. Предоплата 50 % через Kaspi, когда превью понравится.";
  const price = customDetail === null ? "" : "Скажем точную цену. ";
  return `${price}Оплата через Kaspi, потом ${forMountain ? "пришлём вашу личную ссылку" : "пришлём сертификат"}.`;
}

export function StepDone({ order, phone, receipt }: { order: Order; phone: string; receipt: Receipt }) {
  return (
    <div className="grid min-h-[50vh] content-center justify-items-start gap-4 py-8">
      <FoundMark word="Спасибо" size="large" />
      <p className="t-4">
        Приняли вашу заявку. Напишем в WhatsApp на <span className="whitespace-nowrap">{phone}</span>.
      </p>
      <p>{nextSteps(order)} Отвечаем пн–сб, 10:00–19:00.</p>
      <p className="small num">Номер заявки {receipt.id}</p>
      {!receipt.trial && receipt.unsent.length > 0 && (
        <p className="small">
          Не поместились файлы: {receipt.unsent.join(", ")}.{" "}
          <a
            className="link"
            href={whatsappWith(`Здравствуйте! Файлы к заявке ${receipt.id}:`)}
            target="_blank"
            rel="noreferrer"
          >
            Пришлите их в WhatsApp
          </a>
          .
        </p>
      )}
      {receipt.trial && <p className="small">Это пробный адрес, заявка никуда не ушла.</p>}
    </div>
  );
}
