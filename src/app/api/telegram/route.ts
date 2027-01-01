import { isSame } from "@/lib/orders/compare";
import { isBotReady, webhookSecret } from "@/lib/orders/telegram/api";
import { handleUpdate, type Update } from "@/lib/orders/telegram/bot";

/** Telegram calls it on the live site when the owner writes to the bot or presses a button. */
export async function POST(request: Request) {
  const secret = request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!isBotReady() || !isSame(secret, webhookSecret())) return new Response(null, { status: 401 });
  const update = (await request.json().catch(() => null)) as Update | null;
  // Always 200: otherwise Telegram sends the same update again and again.
  if (update) {
    await handleUpdate(update).catch((error) => console.error("Telegram update was not handled", error));
  }
  return new Response(null, { status: 200 });
}
