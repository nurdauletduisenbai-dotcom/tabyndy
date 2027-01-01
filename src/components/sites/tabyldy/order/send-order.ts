import type { Order, OrderDraft } from "./order-draft";
import type { Receipt } from "./step-done";

/** Sends the order to this site's own endpoint. Files stay in the browser: only their names are listed. */
export async function sendOrder(order: Order, draft: OrderDraft, phone: string): Promise<Receipt> {
  const response = await fetch("/api/order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ product: order.product.slug, phone, buyer: draft.buyer, rows: order.rows }),
  });
  if (!response.ok) throw new Error(`Order was not accepted: HTTP ${response.status}`);
  return (await response.json()) as Receipt;
}
