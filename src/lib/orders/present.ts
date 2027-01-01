import type { SavedOrder } from "./order-store";

const when = new Intl.DateTimeFormat("ru-RU", {
  timeZone: "Asia/Almaty",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

export const formatWhen = (date: Date) => when.format(date);

/** A chat with the buyer in WhatsApp, with the greeting already written. */
export function chatWith({ phone, buyer, number }: SavedOrder) {
  const hello = `Здравствуйте${buyer ? `, ${buyer}` : ""}! Это Magic Puzzle, пишем по заявке ${number}.`;
  return `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(hello)}`;
}

/** The rows without the total and the file names: those are shown apart. */
export const detailsOf = ({ rows }: SavedOrder) =>
  rows.filter(({ label }) => label !== "Итого" && label !== "Файлы");

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
