import { useId } from "react";
import { formatPrice, type Variant } from "../data/products";
import { moveRadioWithArrows } from "../lib/radio-keys";
import { CUSTOM_DETAIL_PRICE } from "./order-draft";

interface CertificateOptionsProps {
  variants: Variant[];
  variant: Variant;
  customDetail: string | null;
  onVariant: (id: string) => void;
  onCustomDetail: (detail: string | null) => void;
}

interface SwitchProps {
  title: string;
  text: string;
  price: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function PricedSwitch({ title, text, price, checked, onChange }: SwitchProps) {
  return (
    <label className="cp-add">
      <span className="cp-text">
        <b>{title}</b>
        <span className="small">{text}</span>
      </span>
      <span className="num cp-plus">{price}</span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

/** Options of a certificate for a mountain: its size, a printed card holder, an extra detail. */
export function CertificateOptions({
  variants,
  variant,
  customDetail,
  onVariant,
  onCustomDetail,
}: CertificateOptionsProps) {
  const id = useId();
  const find = (size: string | undefined, card: boolean) =>
    variants.find((option) => option.gora === size && !!option.card === card);
  const withCard = find(variant.gora, true);
  const withoutCard = find(variant.gora, false);

  return (
    <div className="cp">
      <div className="grid gap-2">
        <span className="micro" id={`${id}-size`}>
          Размер горы
        </span>
        <div
          className="cp-sizes"
          role="radiogroup"
          aria-labelledby={`${id}-size`}
          onKeyDown={moveRadioWithArrows}
        >
          {variants.map((option) => {
            if (!option.gora || option.card) return null;
            const selected = option.gora === variant.gora;
            const [size, height] = option.gora.split(", ");
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                className="cp-size"
                onClick={() => onVariant((find(option.gora, !!variant.card) ?? option).id)}
              >
                <span>
                  <b>{size.replaceAll(" ", "\u00a0")}</b>{" "}
                  <span className="cp-high">{height?.replaceAll(" ", "\u00a0")}</span>
                </span>
                <span className="num whitespace-nowrap">{formatPrice({ price: option.price })}</span>
              </button>
            );
          })}
        </div>
      </div>
      {withCard && withoutCard && (
        <PricedSwitch
          title="Картхолдер"
          text="Открытка из пластика с QR внутри. Без него пришлём ссылку и QR."
          price={`+${formatPrice({ price: withCard.price - withoutCard.price })}`}
          checked={!!variant.card}
          onChange={(checked) => onVariant((checked ? withCard : withoutCard).id)}
        />
      )}
      <div className="cp-own">
        <PricedSwitch
          title="Своя деталь"
          text="Например, цветок или флажок на горе."
          price={`от +${formatPrice({ price: CUSTOM_DETAIL_PRICE })}`}
          checked={customDetail !== null}
          onChange={(checked) => onCustomDetail(checked ? "" : null)}
        />
        {customDetail !== null && (
          <div className="field">
            <label htmlFor={`${id}-detail`}>Что добавить?</label>
            <input
              id={`${id}-detail`}
              ref={(input) => input?.scrollIntoView({ block: "nearest" })}
              value={customDetail}
              maxLength={120}
              placeholder="Флажок на вершине"
              autoComplete="off"
              onChange={(event) => onCustomDetail(event.target.value)}
            />
            <span className="field-hint">Точную цену скажем до оплаты.</span>
          </div>
        )}
      </div>
    </div>
  );
}
