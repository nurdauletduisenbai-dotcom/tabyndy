"use client";

import { type ReactNode, useState } from "react";

interface ShareSetupProps {
  title: string;
  /** Goes in front of the link in a message. */
  text: string;
  /** Page address with everything chosen, without the domain; null when it cannot be put into a link. */
  path: string | null;
  /** The note that "copied" takes the place of. */
  children: ReactNode;
}

/** Sends the mountain as set up: the phone's own share sheet, or two chats and a copied link. */
export function ShareSetup({ title, text, path, children }: ShareSetupProps) {
  const [note, setNote] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const address = () => new URL(path ?? "", window.location.origin).href;

  const share = async () => {
    if (!window.matchMedia("(pointer: coarse)").matches || !navigator.share) {
      setIsOpen(!isOpen);
      return;
    }
    try {
      await navigator.share({ title, text, url: address() });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setIsOpen(true);
    }
  };

  const copy = async () => {
    const link = address();
    try {
      await navigator.clipboard.writeText(link);
      setNote("Ссылка скопирована.");
    } catch {
      setNote(link);
    }
  };

  const url = isOpen ? address() : "";
  const chats = [
    { name: "WhatsApp", href: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${text} ${url}`)}` },
    {
      name: "Telegram",
      href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
    },
  ];

  return (
    <>
      {path && (
        <div className="grid justify-items-start gap-3">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <button type="button" className="btn btn-2" onClick={share}>
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
              >
                <path d="M10 12.5V2.5M6.5 5.5 10 2.5l3.5 3M4 9.5v6.2c0 .7.6 1.3 1.3 1.3h9.4c.7 0 1.3-.6 1.3-1.3V9.5" />
              </svg>
              Поделиться
            </button>
            <button type="button" className="link py-2 text-[0.9375rem]" onClick={copy}>
              Скопировать ссылку
            </button>
          </div>
          {isOpen && (
            <div className="chips" role="group" aria-label="Куда отправить">
              {chats.map(({ name, href }) => (
                <a key={name} className="chip" href={href} target="_blank" rel="noopener noreferrer">
                  {name}
                </a>
              ))}
            </div>
          )}
        </div>
      )}
      <p className="micro m-0" aria-live="polite">
        {note || children}
      </p>
    </>
  );
}
