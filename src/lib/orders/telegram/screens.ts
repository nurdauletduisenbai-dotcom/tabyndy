import type { SavedOrder } from "../order-store";
import { capitalize, chatWith, detailsOf, formatWhen } from "../present";
import { ORDER_STATUSES, type OrderStatus } from "../statuses";

/** Telegram takes 4096 signs; the rest of a very long order is on the site. */
const MAX_TEXT = 3500;
const MAX_VALUE = 700;
const PAGE_SIZE = 8;

const MARKS: Record<OrderStatus, string> = { новая: "🔵", "в работе": "🟡", готово: "🟢" };

export const TABS: { label: string; status: OrderStatus | null; empty: string }[] = [
  { label: "Новые", status: "новая", empty: "Новых заявок нет." },
  { label: "В работе", status: "в работе", empty: "В работе ничего нет." },
  { label: "Готово", status: "готово", empty: "Готовых заказов пока нет." },
  { label: "Все", status: null, empty: "Заявок пока нет." },
];

/** Where in the list an order was opened from. */
export interface Place {
  tab: number;
  page: number;
}

interface Button {
  text: string;
  url?: string;
  callback_data?: string;
}

export interface Screen {
  text: string;
  parse_mode: "HTML";
  link_preview_options: { is_disabled: true };
  reply_markup: { inline_keyboard: Button[][] };
}

const screen = (text: string, buttons: Button[][]): Screen => ({
  text,
  parse_mode: "HTML",
  link_preview_options: { is_disabled: true },
  reply_markup: { inline_keyboard: buttons },
});

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max)}…` : text);

/** Telegram refuses "localhost" in buttons; this one opens on the computer the site runs on. */
function orderPage(number: string) {
  const site = process.env.SITE_URL?.startsWith("https://")
    ? process.env.SITE_URL
    : `http://127.0.0.1:${process.env.PORT ?? 3000}`;
  return new URL(`/zayavki/${number}`, site).href;
}

/** One order in full. Without a place it is a message of its own, not opened from the list. */
export function orderScreen(order: SavedOrder, place?: Place): Screen {
  const { number, status, phone, buyer, total, createdAt, files } = order;
  const chat = chatWith(order);
  const origin = place ? `${place.tab}:${place.page}` : "-";
  const lines = [
    `WhatsApp: <a href="${escape(chat)}"><b>${escape(phone)}</b></a>`,
    buyer ? `Имя: <b>${escape(buyer)}</b>` : null,
    "",
    `${MARKS[status]} <b>${capitalize(status)}</b> · заявка ${number}`,
    createdAt ? formatWhen(createdAt) : null,
    "",
  ].filter((line) => line !== null);
  let length = lines.join("\n").length;
  for (const { label, value } of detailsOf(order)) {
    const line = `<b>${escape(label)}:</b> ${escape(cut(value, MAX_VALUE))}`;
    length += line.length;
    if (length > MAX_TEXT) {
      lines.push("Остальное на сайте.");
      break;
    }
    lines.push(line);
  }
  if (total) lines.push("", `<b>Итого: ${escape(total)}</b>`);

  return screen(lines.join("\n"), [
    [{ text: "Открыть на сайте", url: orderPage(number) }],
    [{ text: "Перейти в WhatsApp", url: chat }],
    ORDER_STATUSES.map((option, index) => ({
      text: option === status ? `✓ ${capitalize(option)}` : capitalize(option),
      callback_data: `s:${number}:${index}:${origin}`,
    })),
    ...(place && files.length > 0
      ? [[{ text: `Картинки и файлы: ${files.length}`, callback_data: `f:${number}` }]]
      : []),
    [place ? { text: "‹ К списку", callback_data: `l:${origin}` } : { text: "Все заявки", callback_data: "n" }],
  ]);
}

const orderButton = (order: SavedOrder, { tab, page }: Place): Button => ({
  text: [MARKS[order.status], order.buyer || order.phone, "·", order.total || order.number].join(" "),
  callback_data: `o:${order.number}:${tab}:${page}`,
});

export function listScreen(orders: SavedOrder[], place: Place): Screen {
  const tab = TABS[place.tab] ?? TABS[0];
  const inTab = (status: OrderStatus | null) =>
    orders.filter((order) => status === null || order.status === status);
  const visible = inTab(tab.status);
  const pages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const page = Math.min(place.page, pages - 1);
  const shown = visible.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const index = TABS.indexOf(tab);

  const heading = `<b>${tab.label}: ${visible.length}</b>${pages > 1 ? `, страница ${page + 1} из ${pages}` : ""}`;
  const turns: Button[] = [];
  if (page > 0) turns.push({ text: "‹ Новее", callback_data: `l:${index}:${page - 1}` });
  if (page < pages - 1) turns.push({ text: "Старее ›", callback_data: `l:${index}:${page + 1}` });
  const tabs = TABS.map(({ label, status }, option) => ({
    text: `${option === index ? "✓ " : ""}${label} ${inTab(status).length}`,
    callback_data: `l:${option}:0`,
  }));
  return screen(visible.length ? `${heading}\nНажмите на заявку, чтобы открыть.` : tab.empty, [
    ...shown.map((order) => [orderButton(order, { tab: index, page })]),
    ...(turns.length ? [turns] : []),
    tabs.slice(0, 2),
    tabs.slice(2),
  ]);
}

/** Orders whose number, phone or name holds what the owner wrote; a single one is opened at once. */
export function searchScreen(orders: SavedOrder[], query: string): Screen {
  const words = query.trim().toLowerCase();
  // "8 701…" and "+7 701…" are the same number.
  const digits = query.replace(/\D/g, "").replace(/^8(?=\d{10}$)/, "7");
  const found = orders.filter(
    ({ number, phone, buyer }) =>
      number.toLowerCase().includes(words) ||
      buyer.toLowerCase().includes(words) ||
      (digits.length >= 3 && !/[a-zа-яё]/i.test(query) && phone.replace(/\D/g, "").includes(digits)),
  );
  const all = { tab: TABS.length - 1, page: 0 };
  if (found.length === 1) return orderScreen(found[0], all);
  return screen(
    found.length
      ? `<b>Нашлось: ${found.length}</b>`
      : "Ничего не нашлось. Напишите номер заявки, телефон или имя клиента.",
    [
      ...found.slice(0, PAGE_SIZE * 2).map((order) => [orderButton(order, all)]),
      [{ text: "Все заявки", callback_data: "n" }],
    ],
  );
}
