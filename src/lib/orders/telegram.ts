const TIMEOUT_MS = 8000;
const MAX_TEXT = 1500;
/** What the order is about. The phone, the name and the wishes stay on the orders page. */
const ABOUT = /^(Что делаем|Вещь( \d+)?|Сертификат|Вариант)$/;

interface NewOrder {
  number: string;
  total: string;
  rows: { label: string; value: string }[];
}

/** Tells the owner about a new order in Telegram; does nothing until the bot is set up. */
export async function announceOrder({ number, total, rows }: NewOrder) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return;

  const things = rows.filter(({ label }) => ABOUT.test(label)).map(({ value }) => value);
  const text = [`Новая заявка ${number}`, ...things, total && `Итого: ${total}`].filter(Boolean).join("\n");
  const site = process.env.SITE_URL;
  // Telegram refuses buttons that lead to this computer.
  const button = site?.startsWith("https://") && {
    inline_keyboard: [[{ text: "Открыть заявки", url: new URL("/zayavki", site).href }]],
  };
  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chat,
      text: text.slice(0, MAX_TEXT),
      ...(button && { reply_markup: button }),
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Telegram answered HTTP ${response.status}`);
}
