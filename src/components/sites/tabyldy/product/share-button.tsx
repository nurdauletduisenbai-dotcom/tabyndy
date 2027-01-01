"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { formatPrice, type Product, productNumber } from "../data/products";
import { useReadyText } from "../price-line";
import { drawGift, sharePicture } from "./share-picture";

type State = "idle" | "busy" | "saved" | "shared" | "error";

const messages: Record<State, string> = {
  idle: "",
  busy: "",
  saved: "Картинка сохранена. Отправьте её тому, чьё мнение важно.",
  shared: "Отправили. Ждите ответа.",
  error: "Картинка не собралась. Обновите страницу и попробуйте ещё раз.",
};

/** Makes a picture of the gift to ask family what they think. */
export function ShareButton({ product, name }: { product: Product; name: string }) {
  const ready = useReadyText(product.leadDays);
  const [state, setState] = useState<State>("idle");

  const share = async () => {
    setState("busy");
    try {
      const picture = await drawGift({
        image: product.image,
        number: productNumber(product),
        product: product.name,
        name: name.trim(),
        price: formatPrice(product),
        ready,
      });
      const result = await sharePicture(picture);
      setState(result === "cancelled" ? "idle" : result);
    } catch {
      setState("error");
    }
  };

  return (
    <div className="grid gap-2">
      <button
        type="button"
        className="btn btn-2"
        onClick={share}
        disabled={state === "busy"}
        aria-busy={state === "busy" || undefined}
      >
        {state === "busy" ? "Собираем картинку…" : "Показать близким"}
      </button>
      <p className={cn("micro min-h-[1.2em]", state === "error" && "text-route-text")} aria-live="polite">
        {messages[state]}
      </p>
    </div>
  );
}
