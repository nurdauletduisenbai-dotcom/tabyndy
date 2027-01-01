import type { Order, OrderDraft } from "./order-draft";
import { packFiles } from "./pack-files";
import type { Receipt } from "./step-done";

/** Sends the order with its files to this site's own endpoint. */
export async function sendOrder(order: Order, draft: OrderDraft, phone: string): Promise<Receipt> {
  const { packed, unsent } = await packFiles(draft.files);
  const form = new FormData();
  form.set(
    "order",
    JSON.stringify({
      product: order.product.slug,
      phone,
      buyer: draft.buyer,
      total: order.price,
      rows: order.rows,
    }),
  );
  packed.forEach((file) => form.append("file", file, file.name));
  const response = await fetch("/api/order", { method: "POST", body: form });
  if (!response.ok) throw new Error(`Order was not accepted: HTTP ${response.status}`);
  const accepted = (await response.json()) as Omit<Receipt, "unsent">;
  return { ...accepted, unsent };
}
