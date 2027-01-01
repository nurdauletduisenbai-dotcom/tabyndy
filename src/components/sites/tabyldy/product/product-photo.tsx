"use client";

import Image from "next/image";
import { type PointerEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { type Product, productNumber } from "../data/products";

const SIZES = "(min-width: 1024px) 56vw, (min-width: 768px) 50vw, 100vw";
const SWIPE_PX = 44;
const TAP_PX = 8;

/** A plate over the photo with the text we will put on the gift. */
function NamePlate({ name }: { name: string }) {
  const text = `Напишем: ${name}`;
  const width = Math.round(56 + 9.6 * text.length);
  return (
    <svg
      className="absolute bottom-4 left-4 z-[2] md:bottom-6 md:left-6"
      width={width}
      height={44}
      viewBox={`0 0 ${width} 44`}
      aria-label="Подпись на вещи с вашим именем"
      role="img"
    >
      <rect
        x={0.75}
        y={0.75}
        width={width - 1.5}
        height={42.5}
        rx={10}
        fill="var(--paper)"
        stroke="var(--line)"
        strokeWidth={1.5}
      />
      <circle cx={20} cy={22} r={4.5} fill="none" stroke="var(--ink)" strokeWidth={1.5} />
      <text
        key={name}
        x={36}
        y={28.5}
        className="anim-name-in text-[15px] font-semibold tracking-[-0.01em]"
        fill="var(--ink)"
      >
        {text}
      </text>
    </svg>
  );
}

/** One or two photos: tap or swipe to change them. */
export function ProductPhoto({ product, name }: { product: Product; name: string }) {
  const [shown, setShown] = useState(0);
  const press = useRef<{ x: number; y: number } | null>(null);
  const photos = product.image2 && !product.soon ? [product.image, product.image2] : [product.image];
  const canSwitch = photos.length > 1;

  const onPointerUp = (event: PointerEvent) => {
    const start = press.current;
    press.current = null;
    if (!start || !canSwitch) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > 1.3 * Math.abs(dy)) setShown(dx < 0 ? 1 : 0);
    else if (Math.abs(dx) < TAP_PX && Math.abs(dy) < TAP_PX) setShown((shown + 1) % photos.length);
  };

  return (
    <div
      data-route-start
      className={cn("tile-ph select-none", canSwitch && "cursor-pointer touch-pan-y")}
      onPointerDown={(event) => (press.current = { x: event.clientX, y: event.clientY })}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (press.current = null)}
    >
      <span className="tile-no">{productNumber(product)}</span>
      {photos.map((src, index) => (
        <Image
          key={src}
          src={src}
          alt={index === 0 ? product.name : `${product.name}, фото ${index + 1}`}
          aria-hidden={shown !== index || undefined}
          fill
          priority={index === 0}
          draggable={false}
          sizes={SIZES}
          className={cn(
            "object-cover transition-opacity duration-500 ease-out",
            shown === index ? "opacity-100" : "opacity-0",
          )}
        />
      ))}
      {product.soon && (
        <span className="absolute top-4 right-4 z-[2] rounded-s bg-paper px-3 py-1.5 text-[0.8125rem] font-medium md:top-6 md:right-6">
          Картинка. Образец в работе
        </span>
      )}
      {name && <NamePlate name={name} />}
      {canSwitch && (
        <div className="absolute right-4 bottom-4 z-[2] flex gap-1.5 md:right-6 md:bottom-6">
          {photos.map((src, index) => (
            <button
              key={src}
              type="button"
              aria-label={`Фото ${index + 1} из ${photos.length}`}
              aria-pressed={shown === index}
              onPointerDown={(event) => event.stopPropagation()}
              onPointerUp={(event) => event.stopPropagation()}
              onClick={() => setShown(index)}
              className="grid h-8 w-8 place-items-center"
            >
              <span
                className={cn(
                  "block h-2 w-2 rounded-full transition-colors",
                  shown === index ? "bg-ink" : "bg-paper/90",
                )}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
