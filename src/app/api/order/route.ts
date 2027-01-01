import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { deleteExpiredOrders, isStoreReady, saveOrder } from "@/lib/orders/order-store";
import { announceOrder } from "@/lib/orders/telegram";
import { readOrder } from "./read-order";

const fail = (error: string, status: number) => Response.json({ error }, { status });

/**
 * Saves an order in Firestore. Without a Firebase key the development site answers with a trial
 * number and says so; the live site refuses, and the dialog offers to send the order in WhatsApp.
 */
export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const order = form && (await readOrder(form));
  if (!order) return fail("Not an order", 400);

  if (!isStoreReady()) {
    if (process.env.NODE_ENV === "production") {
      console.error("Order refused: no Firebase key is set");
      return fail("Orders are not connected", 503);
    }
    return Response.json({ id: `T-${randomUUID().slice(0, 6).toUpperCase()}`, trial: true });
  }

  try {
    const id = await saveOrder(order);
    after(() =>
      announceOrder({ number: id, total: order.total, rows: order.rows }).catch((error) =>
        console.error("Telegram message was not sent", error),
      ),
    );
    after(() => deleteExpiredOrders().catch((error) => console.error("Old orders were not deleted", error)));
    return Response.json({ id, trial: false });
  } catch (error) {
    console.error("Order was not saved", error);
    return fail("Order was not saved", 502);
  }
}
