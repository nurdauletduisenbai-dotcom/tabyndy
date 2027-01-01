import { createHmac } from "node:crypto";

const TIMEOUT_MS = 15_000;

/** Another address is only for a Bot API server of one's own, or a stand-in in tests. */
const api = () => process.env.TELEGRAM_API_URL ?? "https://api.telegram.org";

const token = () => process.env.TELEGRAM_BOT_TOKEN ?? "";

/** The one chat the bot answers and writes to. */
export const ownerChat = () => process.env.TELEGRAM_CHAT_ID ?? "";

export const isBotReady = () => !!token() && !!ownerChat();

/** Telegram repeats it with every update, which proves the update came from Telegram. */
export const webhookSecret = () => createHmac("sha256", token()).update("webhook").digest("hex");

export class TelegramError extends Error {
  constructor(
    readonly code: number,
    description: string,
  ) {
    super(`Telegram answered ${code}: ${description}`);
  }
}

/** Calls a method of the Bot API. Errors never hold the address: the token is a part of it. */
export async function call(method: string, body: object | FormData, timeout = TIMEOUT_MS): Promise<unknown> {
  const isForm = body instanceof FormData;
  const response = await fetch(`${api()}/bot${token()}/${method}`, {
    method: "POST",
    headers: isForm ? undefined : { "Content-Type": "application/json" },
    body: isForm ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  });
  const answer = (await response.json().catch(() => ({}))) as { result?: unknown; description?: string };
  if (!response.ok) throw new TelegramError(response.status, answer.description ?? "no description");
  return answer.result;
}
