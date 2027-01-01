import { getOrder, type IncomingOrder, listOrders, readOrderFile, setOrderStatus } from "../order-store";
import { isOrderNumber, ORDER_STATUSES } from "../statuses";
import { call, isBotReady, ownerChat, TelegramError } from "./api";
import { listScreen, orderScreen, type Place, type Screen, searchScreen, TABS } from "./screens";

type OrderFile = IncomingOrder["files"][number];

/** The parts of an update the bot reads. */
export interface Update {
  update_id: number;
  message?: { chat: { id: number }; text?: string };
  callback_query?: {
    id: string;
    data?: string;
    message?: { message_id: number; chat: { id: number } };
  };
}

export const COMMANDS = [
  { command: "novye", description: "Новые заявки" },
  { command: "vrabote", description: "Заявки в работе" },
  { command: "gotovo", description: "Готовые" },
  { command: "vse", description: "Все заявки" },
];

const WELCOME = [
  "Здесь все заявки с сайта Magic Puzzle.",
  "",
  "Новая заявка придёт сама: с телефоном, картинками и кнопками.",
  "Списки открываются кнопками внизу.",
  "Чтобы найти заявку, напишите её номер, телефон или имя клиента.",
].join("\n");

const send = (body: object) => call("sendMessage", { chat_id: ownerChat(), ...body });

/** Sends the files of an order, as an answer to its message when there is one. */
async function sendFiles(files: OrderFile[], replyTo?: number) {
  for (const { name, type, data } of files) {
    const post = (method: string, field: string) => {
      const form = new FormData();
      form.set("chat_id", ownerChat());
      if (replyTo) form.set("reply_parameters", JSON.stringify({ message_id: replyTo }));
      form.set(field, new Blob([new Uint8Array(data)], { type }), name);
      return call(method, form);
    };
    const isPicture = ["image/jpeg", "image/png", "image/webp"].includes(type);
    // Telegram refuses some pictures, very long ones for example, but takes any file.
    const asFile = () => post("sendDocument", "document");
    await (isPicture ? post("sendPhoto", "photo").catch(asFile) : asFile());
  }
}

/** Tells the owner about a new order; does nothing until the bot is set up. */
export async function announceOrder(number: string, files: OrderFile[]) {
  if (!isBotReady()) return;
  const order = await getOrder(number);
  if (!order) return;
  const sent = (await send(orderScreen(order))) as { message_id: number };
  await sendFiles(files, sent.message_id);
}

function readPlace(tab: string | undefined, page: string | undefined): Place | undefined {
  const place = { tab: Number(tab), page: Number(page) };
  const isValid = TABS[place.tab] && Number.isInteger(place.page) && place.page >= 0;
  return isValid ? place : undefined;
}

/** Does what a button asks for and returns the short note shown over the chat. */
async function press(data: string, messageId: number): Promise<string> {
  const [action, ...rest] = data.split(":");
  const show = (screen: Screen) =>
    call("editMessageText", { chat_id: ownerChat(), message_id: messageId, ...screen }).catch((error) => {
      // The same button pressed twice: nothing to change.
      const isSame = error instanceof TelegramError && error.message.includes("not modified");
      if (!isSame) throw error;
    });

  if (action === "n") {
    await send(listScreen(await listOrders(), { tab: 0, page: 0 }));
    return "";
  }
  if (action === "l") {
    await show(listScreen(await listOrders(), readPlace(rest[0], rest[1]) ?? { tab: 0, page: 0 }));
    return "";
  }

  const number = rest[0];
  const order = isOrderNumber(number) ? await getOrder(number) : null;
  if (!order) return "Этой заявки уже нет.";

  if (action === "o") {
    await show(orderScreen(order, readPlace(rest[1], rest[2])));
    return "";
  }
  if (action === "s") {
    const status = ORDER_STATUSES[Number(rest[1])];
    if (!status) return "";
    await setOrderStatus(order.number, status);
    await show(orderScreen({ ...order, status }, readPlace(rest[2], rest[3])));
    return `Статус: ${status}`;
  }
  if (action === "f") {
    const files = await Promise.all(order.files.map((_, index) => readOrderFile(order.number, index + 1)));
    await sendFiles(
      files.filter((file) => file !== null),
      messageId,
    );
  }
  return "";
}

async function answer(text: string) {
  const words = text.trim();
  const command = words.match(/^\/(\w+)/)?.[1];
  if (command === "start" || command === "help") {
    const labels = TABS.map(({ label }) => ({ text: label }));
    await send({
      text: WELCOME,
      reply_markup: {
        keyboard: [labels.slice(0, 2), labels.slice(2)],
        resize_keyboard: true,
        is_persistent: true,
      },
    });
    return;
  }
  const tab = command
    ? COMMANDS.findIndex((known) => known.command === command)
    : TABS.findIndex(({ label }) => label.toLowerCase() === words.toLowerCase());
  const orders = await listOrders();
  await send(tab >= 0 ? listScreen(orders, { tab, page: 0 }) : searchScreen(orders, words));
}

/** Answers the owner. Anybody else who finds the bot gets no answer at all. */
export async function handleUpdate({ message, callback_query: pressed }: Update) {
  const chat = message?.chat.id ?? pressed?.message?.chat.id;
  if (!isBotReady() || String(chat) !== ownerChat()) return;
  if (message?.text) await answer(message.text);
  if (pressed?.message) {
    let note = "Не получилось. Попробуйте ещё раз.";
    try {
      note = await press(pressed.data ?? "", pressed.message.message_id);
    } finally {
      // Without an answer the button keeps spinning.
      await call("answerCallbackQuery", { callback_query_id: pressed.id, text: note });
    }
  }
}
