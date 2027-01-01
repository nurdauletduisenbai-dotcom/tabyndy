import type { MouseEvent } from "react";
import { telegramWith, whatsappWith } from "./lib/links";

interface ChatMessageProps {
  text: string;
  /** Said above and below the message. */
  before: string;
  after: string;
  afterClassName?: string;
  /** Can stop the chat from opening, when something is still missing. */
  onSend: (event: MouseEvent) => void;
}

/** The message as it will look in the chat, and the two chats it can be sent to. */
export function ChatMessage({ text, before, after, afterClassName = "small", onSend }: ChatMessageProps) {
  return (
    <div className="grid min-w-0 content-start gap-4">
      <p className="small m-0">{before}</p>
      <div className="rounded-tile bg-[#D9DCDF] p-4 sm:p-5">
        <div
          className="relative ml-auto max-w-[92%] rounded-[14px] rounded-tr-[4px] bg-[#DCF5C6] px-4 pt-3 pb-5 text-[0.9375rem] leading-snug shadow-[0_1px_1px_rgba(0,0,0,0.08)] [overflow-wrap:anywhere]"
          aria-live="polite"
        >
          {text}
          <span className="absolute right-3 bottom-1.5 text-[0.6875rem] text-ink-2" aria-hidden>
            сейчас
          </span>
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-[1fr_auto] md:grid-cols-1 lg:grid-cols-[1fr_auto]">
        <a className="btn" href={whatsappWith(text)} target="_blank" rel="noreferrer" onClick={onSend}>
          Написать в WhatsApp
        </a>
        <a className="btn btn-2" href={telegramWith(text)} target="_blank" rel="noreferrer" onClick={onSend}>
          В Telegram
        </a>
      </div>
      <p className={`${afterClassName} m-0`}>{after}</p>
    </div>
  );
}
