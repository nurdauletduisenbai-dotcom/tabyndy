/** Starts the Telegram bot together with the server. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { startBot } = await import("./lib/orders/telegram/start");
  // Not awaited: the site must open even when Telegram does not answer.
  void startBot();
}
