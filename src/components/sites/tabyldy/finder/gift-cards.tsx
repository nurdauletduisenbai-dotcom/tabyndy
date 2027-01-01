"use client";

import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { hasGreeting } from "../data/products";
import { RACE_MAP } from "../data/races";
import { GreetingBadge } from "../greeting/greeting-badge";
import { keyringBySlug } from "../keyrings/keyrings";
import { formatDay } from "../lib/dates";
import type { GiftMatch } from "../lib/match-gifts";
import { keepPrepositions } from "../lib/typography";
import { useOrder } from "../order/order-context";

const STONE = "kamennaya-vershina";
const FIGURE = "figurka-po-foto";
const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export const matchPrice = ({ from, price }: GiftMatch) =>
  `${from ? "от " : ""}${price.toLocaleString("ru-RU")} ₸`;

function matchAddress({ product, variant }: GiftMatch) {
  const path = `/podarki/${product.slug}`;
  if (!variant) return path;
  return `${path}?${product.slug === STONE ? "v" : "variant"}=${variant.id}`;
}

/** Names the variant when it matters which one fits. */
function variantNote({ product, variant, from }: GiftMatch) {
  if (product.soon || !variant || (from && product.slug !== FIGURE)) return null;
  return variant.label;
}

/** Products with a page of their own to set them up lead there instead of straight to the order. */
function setupLabel(slug: string) {
  if (slug === STONE) return "Выбрать гору";
  if (slug === RACE_MAP) return "Выбрать забег";
  return keyringBySlug(slug) ? "Покрутить в 3D" : null;
}

function Term({ match, due }: { match: GiftMatch; due: Date | null }) {
  const { instant, ready, tight, product, variant } = match;
  let text = product.when ?? variant?.when ?? "срок скажем в чате";
  if (instant) text = "приходит сразу";
  else if (ready) text = `готово к ${formatDay(ready)}${tight && due ? ", впритык" : ""}`;
  return (
    <span className="when">
      <span className="route-dot" aria-hidden />
      <span>{text}</span>
    </span>
  );
}

interface MatchProps {
  match: GiftMatch;
  due: Date | null;
}

export function BestGift({ match, due }: MatchProps) {
  const order = useOrder();
  const { product, variant, why, need } = match;
  const address = matchAddress(match);
  const setup = setupLabel(product.slug);
  const note = variantNote(match);
  return (
    <article className="pod-best">
      <Link href={address} className="pod-best-ph group" aria-hidden tabIndex={-1}>
        <Image
          src={product.image}
          alt={product.name}
          fill
          priority
          sizes="(min-width: 768px) 46vw, 100vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
        />
      </Link>
      <div className="grid content-center justify-items-start gap-5">
        <div className="grid gap-3">
          <h3 className="t-2">
            <Link href={address}>{keepPrepositions(product.name)}</Link>
          </h3>
          <p className="lead text-ink!">{why}</p>
        </div>
        <div className="grid gap-1.5">
          <span className="price-line text-[1.125rem]">
            <span>{matchPrice(match)}</span>
            <Term match={match} due={due} />
          </span>
          {note && <span className="small">{note}</span>}
          <span className="small">{need}</span>
        </div>
        {hasGreeting(product.slug) && <GreetingBadge className="w-fit" />}
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {setup ? (
            <Link href={address} className="btn">
              {setup}
            </Link>
          ) : (
            <>
              <button
                type="button"
                className="btn"
                aria-haspopup="dialog"
                onClick={() => order.open({ product: product.slug, variant: variant?.id })}
              >
                Заказать с превью
              </button>
              <Link href={address} className="link">
                Подробнее
              </Link>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

function GiftCard({ match, due }: MatchProps) {
  const { product, why } = match;
  const note = variantNote(match);
  return (
    <Link href={matchAddress(match)} className="tile group h-full">
      <div className="tile-ph">
        <Image
          src={product.image}
          alt={product.name}
          fill
          sizes="(min-width: 1024px) 28vw, (min-width: 768px) 33vw, 50vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
      </div>
      <div className="grid gap-1.5">
        <h3 className="tile-name">{keepPrepositions(product.name)}</h3>
        <p className="pod-why">{why}</p>
        <span className="price-line text-[0.9375rem]">
          <span>{matchPrice(match)}</span>
          <Term match={match} due={due} />
        </span>
        {note && <span className="micro">{note}</span>}
      </div>
    </Link>
  );
}

export function GiftGrid({ matches, due }: { matches: GiftMatch[]; due: Date | null }) {
  const still = useReducedMotion();
  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 md:gap-x-6 md:gap-y-12">
      {matches.map((match, index) => (
        <motion.li
          key={match.product.slug}
          initial={still ? { opacity: 0 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: still ? 0.15 : 0.45,
            ease: EASE_OUT,
            delay: still ? 0 : (index % 6) * 0.05,
          }}
        >
          <GiftCard match={match} due={due} />
        </motion.li>
      ))}
    </ul>
  );
}
