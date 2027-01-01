import { call, isBotReady, TelegramError, webhookSecret } from "./api";
import { COMMANDS, handleUpdate, type Update } from "./bot";

const ALLOWED = ["message", "callback_query"];
const WAIT_SECONDS = 50;
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Asks Telegram for updates again and again: it cannot reach a site on somebody's computer itself. */
async function poll() {
  let offset = 0;
  let isTaken = false;
  for (;;) {
    try {
      const body = { offset, timeout: WAIT_SECONDS, allowed_updates: ALLOWED };
      const updates = (await call("getUpdates", body, (WAIT_SECONDS + 10) * 1000)) as Update[];
      isTaken = false;
      for (const update of updates) {
        offset = update.update_id + 1;
        await handleUpdate(update).catch((error) => console.error("Telegram update was not handled", error));
      }
    } catch (error) {
      // 409: the live site, or a second copy of this one, already listens to the bot.
      const nowTaken = error instanceof TelegramError && error.code === 409;
      if (nowTaken && !isTaken) console.warn("The Telegram bot is used by another copy of the site");
      isTaken = nowTaken;
      await pause(nowTaken ? 30_000 : 5000);
    }
  }
}

/** Runs once when the server starts. The live site is told about updates, any other copy asks for them. */
export async function startBot() {
  if (!isBotReady()) return;
  await call("setMyCommands", { commands: COMMANDS }).catch((error) =>
    console.error("Telegram commands were not set", error),
  );
  const site = process.env.SITE_URL;
  if (process.env.NODE_ENV === "production" && site?.startsWith("https://")) {
    await call("setWebhook", {
      url: new URL("/api/telegram", site).href,
      secret_token: webhookSecret(),
      allowed_updates: ALLOWED,
    }).catch((error) => console.error("Telegram webhook was not set", error));
    return;
  }
  void poll();
}
