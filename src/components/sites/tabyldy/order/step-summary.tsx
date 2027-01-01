import Link from "next/link";
import type { RefObject } from "react";
import { whatsappWith } from "../lib/links";
import { normalizePhone } from "../lib/phone";
import type { Order, OrderDraft } from "./order-draft";

export interface SummaryErrors {
  phone: boolean;
  consent: boolean;
  sending: boolean;
}

interface StepSummaryProps {
  order: Order;
  draft: OrderDraft;
  errors: SummaryErrors;
  phoneInput: RefObject<HTMLInputElement | null>;
  consentInput: RefObject<HTMLInputElement | null>;
  onChange: (patch: Partial<OrderDraft>) => void;
  onPhoneError: (wrong: boolean) => void;
}

/** The message is under the consent, below the edge of a phone screen. */
const showError = (message: HTMLElement | null) => message?.scrollIntoView({ block: "nearest" });

export function StepSummary({
  order,
  draft,
  errors,
  phoneInput,
  consentInput,
  onChange,
  onPhoneError,
}: StepSummaryProps) {
  const checkPhone = () => {
    const phone = normalizePhone(draft.phone);
    if (phone) onChange({ phone });
    else if (draft.phone.trim()) onPhoneError(true);
  };

  return (
    <>
      <dl className="sum">
        {order.rows.map(({ label, value }) => (
          <div key={label} className={label === "Итого" ? "sum-all" : undefined}>
            <dt>{label}</dt>
            <dd className={label === "Итого" ? "num" : undefined}>{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="field">
          <label htmlFor="order-phone">Ваш номер в WhatsApp</label>
          <input
            ref={phoneInput}
            id="order-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={24}
            placeholder="+7 701 123 45 67"
            value={draft.phone}
            aria-invalid={errors.phone || undefined}
            aria-describedby={errors.phone ? "order-phone-error" : undefined}
            onChange={(event) => {
              onChange({ phone: event.target.value });
              onPhoneError(false);
            }}
            onBlur={checkPhone}
          />
          {errors.phone && (
            <span id="order-phone-error" className="field-error" role="alert">
              Проверьте номер. Например, +7 701 123 45 67.
            </span>
          )}
        </div>
        <div className="field">
          <label htmlFor="order-buyer">Ваше имя, если хотите</label>
          <input
            id="order-buyer"
            autoComplete="given-name"
            maxLength={60}
            value={draft.buyer}
            onChange={(event) => onChange({ buyer: event.target.value })}
          />
        </div>
      </div>

      <label className="flex cursor-pointer items-start gap-3 text-[0.9375rem]">
        <input
          ref={consentInput}
          type="checkbox"
          checked={draft.agreed}
          aria-invalid={(errors.consent && !draft.agreed) || undefined}
          className="mt-1 size-[18px] flex-none accent-ink"
          onChange={(event) => onChange({ agreed: event.target.checked })}
        />
        <span>
          Принимаю{" "}
          <Link href="/usloviya" className="link" target="_blank" rel="noreferrer">
            условия заказа
          </Link>{" "}
          и{" "}
          <Link href="/privacy" className="link" target="_blank" rel="noreferrer">
            политику данных
          </Link>
          .
          {errors.consent && !draft.agreed && (
            <span className="field-error block">Поставьте галочку, и заявка уйдёт.</span>
          )}
        </span>
      </label>

      {errors.sending && (
        <p ref={showError} className="field-error" role="alert">
          Заявка не ушла. Попробуйте ещё раз или{" "}
          <a className="link" href={whatsappWith(order.message)} target="_blank" rel="noreferrer">
            пришлите её в WhatsApp
          </a>
          .
        </p>
      )}
    </>
  );
}
