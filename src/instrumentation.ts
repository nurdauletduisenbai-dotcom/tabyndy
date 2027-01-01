/** Starts the Telegram bot together with the server and has the pages made anew. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { startBot } = await import("./lib/orders/telegram/start");
  const { refreshPages } = await import("./lib/refresh");
  // Not awaited: the site must open even when Telegram does not answer.
  void startBot();
  void refreshPages();
}
