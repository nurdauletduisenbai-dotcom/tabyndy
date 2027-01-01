import { randomUUID } from "node:crypto";
import { after } from "next/server";
import { isStoreReady } from "@/lib/database";
import { addressOf, isOverLimit } from "@/lib/limit";
import { deleteExpiredOrders, saveOrder } from "@/lib/orders/order-store";
import { announceOrder } from "@/lib/orders/telegram/bot";
import { readOrder } from "./read-order";

/** In bytes: six files of the allowed size and the order itself. */
const MAX_BODY = 5_000_000;
/** Orders in ten minutes from one address and from everybody: a flood would fill the database and the chat. */
const MAX_FROM_ONE = 10;
const MAX_IN_ALL = 100;

const fail = (error: string, status: number) => Response.json({ error }, { status });

/**
 * Saves an order in Firestore. Without a Firebase key the development site answers with a trial
 * number and says so; the live site refuses, and the dialog offers to send the order in WhatsApp.
 */
export async function POST(request: Request) {
  const size = Number(request.headers.get("content-length"));
  if (!size || size > MAX_BODY) return fail("Too large", 413);
  if (isOverLimit(`order ${addressOf(request.headers)}`, MAX_FROM_ONE) || isOverLimit("orders", MAX_IN_ALL)) {
    return fail("Too many orders", 429);
  }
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
      announceOrder(id, order.files).catch((error) =>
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
