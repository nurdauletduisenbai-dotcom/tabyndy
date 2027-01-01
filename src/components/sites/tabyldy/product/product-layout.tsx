"use client";

import Link from "next/link";
import { type ReactNode, useCallback, useLayoutEffect, useRef, useState } from "react";
import { BottomBar } from "../bottom-bar";
import { hasGreeting, inputLabels, type Product, tierLabels, type Variant } from "../data/products";
import { GreetingBadge } from "../greeting/greeting-badge";
import { GUARANTEE, whatsappWith } from "../lib/links";
import { capitalize, keepPrepositions, withFullStop } from "../lib/typography";
import type { OrderRequest } from "../order/order-context";
import { useOrder } from "../order/order-context";
import { withCustomDetail } from "../order/order-draft";
import { PriceLine } from "../price-line";
import { type Point, RouteLine } from "../route-line";

const COMPANIES = "b2b";
const BATCH_FORM = "/kompaniyam#zayavka";
/** Below this width the photo is above the text and there is nothing to connect. */
const LINE_MIN_WIDTH = 720;
const REMEASURE_MS = [400, 1400, 3000];

interface Line {
  width: number;
  height: number;
  points: Point[];
}

/** The orange line from the photo, past the description, down to the dot by the price. */
function useRouteToPrice() {
  const root = useRef<HTMLDivElement>(null);
  const [line, setLine] = useState<Line | null>(null);

  const measure = useCallback(() => {
    const view = root.current;
    const photo = Array.from(view?.querySelectorAll("[data-route-start]") ?? []).find(
      (element) => element.getClientRects().length,
    );
    const lead = view?.querySelector("[data-route-over]");
    const dot = view?.querySelector("[data-route-end] .route-dot");
    if (!view || !photo || !lead || !dot) return;
    if (view.clientWidth < LINE_MIN_WIDTH) return setLine(null);
    const box = view.getBoundingClientRect();
    const from = photo.getBoundingClientRect();
    const over = lead.getBoundingClientRect();
    const to = dot.getBoundingClientRect();
    const startX = from.right - box.left;
    const startY = from.top - box.top + 40;
    const turnX = startX + Math.min(48, (to.left - from.right) * 0.4);
    const turnY = (over.bottom + to.top) / 2 - box.top;
    const endX = to.left + to.width / 2 - box.left;
    setLine({
      width: box.width,
      height: box.height,
      points: [
        [startX, startY],
        [turnX, startY],
        [turnX, turnY],
        [endX, turnY],
        [endX, to.top + to.height / 2 - box.top],
      ],
    });
  }, []);

  useLayoutEffect(() => {
    const observer = new ResizeObserver(measure);
    const lead = root.current?.querySelector("[data-route-over]");
    [root.current, lead].forEach((element) => element && observer.observe(element));
    void document.fonts?.ready.then(measure);
    const timers = REMEASURE_MS.map((delay) => window.setTimeout(measure, delay));
    return () => {
      observer.disconnect();
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [measure]);

  return { root, line };
}

function Needs({ product, note }: { product: Product; note: string }) {
  const needs = product.asks ?? product.inputs.map((input) => capitalize(inputLabels[input]));
  return (
    <div className="grid gap-3">
      <h2 className="t-4">Что нужно от вас</h2>
      <ul className="m-0 grid list-none gap-2 p-0">
        {needs.map((need) => (
          <li key={need} className="flex items-baseline gap-3">
            <span aria-hidden className="h-px w-4 flex-none translate-y-[-0.3em] bg-ink" />
            {need}
          </li>
        ))}
      </ul>
      <p className="small">{note}</p>
    </div>
  );
}

interface ProductLayoutProps {
  product: Product;
  variant?: Variant;
  /** Extra detail on a certificate's mountain; it adds to the price. */
  customDetail?: string | null;
  /** The part to connect with the price carries `data-route-start`. */
  photo: ReactNode;
  /** Fields and options between the price and the buttons. */
  children?: ReactNode;
  request?: Omit<OrderRequest, "product">;
  /** Returns false while a field has to be corrected first. */
  canOrder?: () => boolean;
  orderLabel?: string;
  /** Next to the order button. */
  extraAction?: ReactNode;
  eyebrow?: string;
  /** Under the list of what the buyer has to send. */
  note?: string;
  greeting?: boolean;
  guarantee?: boolean;
}

/** Photo on the left; name, price, choices and the order button on the right. */
export function ProductLayout({
  product,
  variant,
  customDetail = null,
  photo,
  children,
  request,
  canOrder,
  orderLabel = "Заказать с превью",
  extraAction,
  eyebrow,
  note = "Сначала пришлём превью. Печатаем после вашего «да».",
  greeting = hasGreeting(product.slug),
  guarantee = true,
}: ProductLayoutProps) {
  const order = useOrder();
  const { root, line } = useRouteToPrice();
  const forCompanies = product.group === COMPANIES;
  const label = product.soon ? "Оставить заявку" : orderLabel;
  const priced = variant
    ? { ...product, unit: undefined, ...withCustomDetail(variant, customDetail) }
    : product;

  const openOrder = () => {
    if (canOrder && !canOrder()) return;
    order.open({ product: product.slug, variant: variant?.id, ...request });
  };

  return (
    <div ref={root} className="relative grid items-start gap-8 md:grid-cols-12 md:gap-x-6">
      <div className="md:col-span-6 lg:col-span-7">{photo}</div>
      <div className="grid gap-8 md:col-span-6 md:pl-10 lg:col-span-5 lg:pl-14">
        <div className="grid gap-4">
          {eyebrow && <p className="m-0 font-medium text-route-text">{eyebrow}</p>}
          <h1 className="t-2">{keepPrepositions(product.name)}</h1>
          <p data-route-over className="lead">
            {withFullStop(product.short)}
          </p>
          <div data-route-end className="mt-3 grid gap-1">
            <PriceLine product={priced} when={variant?.when} className="text-[1.25rem]" />
            {!forCompanies && <span className="micro">{capitalize(tierLabels[product.tier])}</span>}
          </div>
          {greeting && <GreetingBadge className="w-fit" />}
        </div>

        <div className="grid gap-6">
          {children}
          <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
            {forCompanies ? (
              <Link href={BATCH_FORM} className="btn">
                Обсудить партию
              </Link>
            ) : (
              <button
                type="button"
                className="btn hidden md:inline-flex"
                onClick={openOrder}
                aria-haspopup="dialog"
              >
                {label}
              </button>
            )}
            {extraAction}
            <a
              className="link self-center py-2 text-[0.9375rem]"
              href={whatsappWith(`Здравствуйте! Вопрос по вещи «${product.name}»: `)}
              target="_blank"
              rel="noreferrer"
            >
              Задать вопрос в WhatsApp
            </a>
          </div>
        </div>

        <Needs
          product={product}
          note={
            forCompanies ? "Сначала делаем одну вещь на пробу. Партию печатаем после вашего «да»." : note
          }
        />
        <div className="text grid gap-4 border-t border-line pt-8">
          {product.description.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {guarantee && <p className="small">{GUARANTEE}</p>}
        </div>
      </div>

      {line && (
        <RouteLine {...line} draw="mount" delay={0.3} className="absolute top-0 left-0 hidden md:block" />
      )}
      {forCompanies ? (
        <BottomBar href={BATCH_FORM} label="Обсудить партию" />
      ) : (
        <BottomBar product={priced} when={variant?.when} label={label} onAction={openOrder} />
      )}
    </div>
  );
}
