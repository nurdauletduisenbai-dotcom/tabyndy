"use client";

import { useState } from "react";
import { getPrice, priceText } from "../data/prices";
import { cheapest, formatPrice, getProduct, getVariants } from "../data/products";
import { RACE_MAP } from "../data/races";
import { useSearch } from "../lib/search";
import { useAnswer } from "../lib/stored-answers";
import { CertificateView } from "./certificate-view";
import { NameField } from "./name-field";
import { ProductLayout } from "./product-layout";
import { ProductPhoto } from "./product-photo";
import { RaceMapView } from "./race-map-view";
import { ShareButton } from "./share-button";
import { VariantChips } from "./variant-chips";

const COMPANIES = "b2b";
const FIGURE = "figurka-po-foto";
const PET = "pet";
const HELD_ITEM = "figurka-po-foto.item";

interface HeldItemProps {
  value: string;
  total?: number;
  onChange: (value: string) => void;
}

/** Figures of people can hold something of their own. */
function HeldItemField({ value, total, onChange }: HeldItemProps) {
  return (
    <div className="field max-w-[420px]">
      <label htmlFor="held-item">
        Предмет в руку, +{priceText(HELD_ITEM)}. Можно не указывать
      </label>
      <input
        id="held-item"
        value={value}
        maxLength={30}
        placeholder="Кружка, гитара, ноутбук"
        autoComplete="off"
        onChange={(event) => onChange(event.target.value)}
      />
      {value.trim() && total !== undefined && (
        <span className="field-hint">Вместе {formatPrice({ price: total })}.</span>
      )}
    </div>
  );
}

function PlainProductView({ slug }: { slug: string }) {
  const product = getProduct(slug);
  const requested = useSearch().get("variant") ?? undefined;
  const [name] = useAnswer("name");
  const [variantId, setVariantId] = useState(requested);
  const [heldItem, setHeldItem] = useState("");
  const variants = getVariants(slug);
  const variant = variants.find(({ id }) => id === variantId) ?? cheapest(variants);
  const forCompanies = product.group === COMPANIES;
  const canHold = slug === FIGURE && variant?.id !== PET;
  const item = canHold ? heldItem.trim() : "";

  return (
    <ProductLayout
      product={product}
      variant={variant}
      photo={<ProductPhoto product={product} name={forCompanies ? "" : name} />}
      request={{
        details: item
          ? [{ label: "Предмет в руку", value: `${item}, +${priceText(HELD_ITEM)}` }]
          : undefined,
      }}
      extraAction={!forCompanies && <ShareButton product={product} name={name} />}
    >
      {variants.length > 1 && (
        <div className="grid gap-2">
          <VariantChips
            label="Размер или вариант"
            variants={variants}
            selected={variant?.id}
            onSelect={setVariantId}
          />
          {slug === FIGURE && (
            <p className="small">На фото фигурка с ручной росписью и предметами в руках.</p>
          )}
        </div>
      )}
      {!forCompanies && <NameField label="Чьё имя?" />}
      {canHold && (
        <HeldItemField
          value={heldItem}
          total={variant && variant.price + getPrice(HELD_ITEM)}
          onChange={setHeldItem}
        />
      )}
    </ProductLayout>
  );
}

const CERTIFICATE = "sertifikat";

export function ProductView({ slug }: { slug: string }) {
  if (slug === CERTIFICATE) return <CertificateView />;
  if (slug === RACE_MAP) return <RaceMapView />;
  return <PlainProductView slug={slug} />;
}
