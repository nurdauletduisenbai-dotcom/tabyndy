"use client";

import Image from "next/image";
import { useState } from "react";
import { cheapest, formatPrice, productGroups, products } from "../data/products";
import { moveRadioWithArrows } from "../lib/radio-keys";
import { SAMPLE_NAME } from "../lib/stored-answers";
import { PriceLine } from "../price-line";
import { CertificateOptions } from "./certificate-options";
import { PartList } from "./part-list";
import { type Order, type OrderDraft, withCustomDetail } from "./order-draft";

/** The size preselected when switching from a sum to a mountain. */
const DEFAULT_MOUNTAIN = "35";

interface StepProductProps {
  order: Order;
  onChange: (patch: Partial<OrderDraft>) => void;
  onName: (name: string) => void;
}

function ProductSelect({ order, onChange }: Pick<StepProductProps, "order" | "onChange">) {
  const [choosing, setChoosing] = useState(false);
  if (!choosing) {
    return (
      <button type="button" className="link w-fit text-[0.9375rem]" onClick={() => setChoosing(true)}>
        Выбрать другую вещь
      </button>
    );
  }
  const groups = productGroups.filter(({ id }) => id !== "b2b" || order.product.group === "b2b");
  return (
    <div className="field">
      <label htmlFor="order-product">Вещь</label>
      <select
        id="order-product"
        autoFocus
        value={order.product.slug}
        onChange={(event) => onChange({ product: event.target.value, variantId: undefined })}
      >
        {groups.map(({ id, label }) => {
          const items = products.filter(({ group }) => group === id);
          return (
            items.length > 0 && (
              <optgroup key={id} label={label}>
                {items.map(({ slug, name }) => (
                  <option key={slug} value={slug}>
                    {name}
                  </option>
                ))}
              </optgroup>
            )
          );
        })}
      </select>
    </div>
  );
}

function VariantChips({ order, onChange }: Pick<StepProductProps, "order" | "onChange">) {
  const { variants, variant, isCertificate } = order;
  return (
    <fieldset className="grid gap-2">
      <legend className="micro mb-2">{isCertificate ? "Сумма" : "Размер или вариант"}</legend>
      <div className="chips" role="radiogroup" onKeyDown={moveRadioWithArrows}>
        {variants
          .filter(({ gora }) => !gora)
          .map(({ id, label, price }) => {
            const selected = id === variant?.id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                className="chip chip-wrap"
                onClick={() => onChange({ variantId: id })}
              >
                {isCertificate ? formatPrice({ price }) : label}
                {variants.length > 1 && !label.includes("₸") && (
                  <span className="num flex-none whitespace-nowrap opacity-60">{formatPrice({ price })}</span>
                )}
              </button>
            );
          })}
      </div>
    </fieldset>
  );
}

export function StepProduct({ order, onChange, onName }: StepProductProps) {
  const { product, variants, variant, isCertificate, forMountain, customDetail, engraving } = order;
  if (order.parts.length) return <PartList parts={order.parts} total={order.price} when={order.term} />;
  const priced = isCertificate && variant ? { ...product, ...withCustomDetail(variant, customDetail) } : product;

  return (
    <>
      <div className="grid grid-cols-[72px_1fr] items-center gap-4">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--r-s)] bg-plaster">
          <Image src={product.image} alt="" fill sizes="72px" className="object-cover" />
        </div>
        <div className="grid gap-1">
          <div className="leading-snug font-semibold">{product.name}</div>
          <PriceLine
            product={priced}
            price={isCertificate ? undefined : variant?.price}
            when={order.term}
            className="text-[0.9375rem]"
          />
        </div>
      </div>

      {!order.fixedCertificate && <ProductSelect order={order} onChange={onChange} />}

      {isCertificate && !order.fixedCertificate && (
        <div className="chips" role="group" aria-label="На что подарить">
          <button
            type="button"
            className="chip"
            aria-pressed={forMountain}
            onClick={() => !forMountain && onChange({ variantId: DEFAULT_MOUNTAIN })}
          >
            На гору
          </button>
          <button
            type="button"
            className="chip"
            aria-pressed={!forMountain}
            onClick={() => forMountain && onChange({ variantId: cheapest(variants)?.id })}
          >
            На сумму
          </button>
        </div>
      )}

      {forMountain && variant ? (
        <CertificateOptions
          variants={variants}
          variant={variant}
          customDetail={customDetail}
          onVariant={(variantId) => onChange({ variantId })}
          onCustomDetail={(detail) => onChange({ customDetail: detail })}
        />
      ) : (
        variants.length > 0 && <VariantChips order={order} onChange={onChange} />
      )}

      {order.inscription ? (
        <div className="grid gap-1">
          <span className="micro">Надпись</span>
          <span className="t-4">{order.inscription}</span>
        </div>
      ) : (
        <div className="field field-lg">
          <label htmlFor="order-name">{engraving.label}</label>
          <input
            id="order-name"
            data-autofocus
            value={engraving.value}
            maxLength={engraving.max}
            placeholder={engraving.placeholder ?? SAMPLE_NAME}
            autoComplete="off"
            onChange={(event) => onName(event.target.value)}
          />
          <span className="field-hint">{engraving.hint}</span>
        </div>
      )}
    </>
  );
}
