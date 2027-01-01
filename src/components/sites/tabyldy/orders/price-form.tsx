"use client";

import { type FormEvent, useEffect, useState, useTransition } from "react";
import { type SaveResult, savePrices } from "@/app/zayavki/ceny/actions";
import { cn } from "@/lib/utils";
import { checkPrice, type PriceEntry, priceSections } from "../data/price-list";
import { formatAmount, type Prices } from "../data/prices";

const inField = (price: number) => formatAmount(price).replace(/\s?₸/, "");

interface PriceFieldProps {
  line: PriceEntry;
  price: number;
  typed?: string;
  disabled: boolean;
  onType: (typed: string) => void;
}

function PriceField({ line: { key, label }, price, typed, disabled, onType }: PriceFieldProps) {
  const checked = typed === undefined ? null : checkPrice(key, typed);
  const error = checked && "error" in checked ? checked.error : null;
  const hint = error ?? (checked && `Сейчас ${formatAmount(price)}`);
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 border-t border-line py-2.5">
      <label htmlFor={key}>{label}</label>
      <span className="flex items-center gap-2">
        <input
          id={key}
          className={cn("price-input num", checked && "is-edited", error && "is-wrong")}
          value={typed ?? inField(price)}
          inputMode="numeric"
          autoComplete="off"
          disabled={disabled}
          aria-invalid={!!error}
          aria-describedby={hint ? `${key}-hint` : undefined}
          onChange={(event) => onType(event.target.value)}
        />
        <span aria-hidden>₸</span>
      </span>
      {hint && (
        <span id={`${key}-hint`} className={cn("col-span-2 text-right", error ? "field-error" : "micro")}>
          {hint}
        </span>
      )}
    </div>
  );
}

/** Every price of the site. Only the edited ones are sent. */
export function PriceForm({ prices }: { prices: Prices }) {
  const [edited, setEdited] = useState<Record<string, string>>({});
  const [result, setResult] = useState<SaveResult | null>(null);
  const [isSaving, startSaving] = useTransition();
  const count = Object.keys(edited).length;
  const isWrong = Object.entries(edited).some(([key, typed]) => "error" in checkPrice(key, typed));

  useEffect(() => {
    if (!count) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [count]);

  const type = (key: keyof Prices, typed: string) => {
    setResult(null);
    const checked = checkPrice(key, typed);
    const isBack = "price" in checked && checked.price === prices[key];
    setEdited((before) => {
      const next = { ...before, [key]: typed };
      if (isBack) delete next[key];
      return next;
    });
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (!count || isWrong) return;
    startSaving(async () => {
      const saved = await savePrices(edited).catch(
        (): SaveResult => ({ ok: false, message: "Не сохранилось: нет связи с сайтом. Попробуйте ещё раз." }),
      );
      setResult(saved);
      if (saved.ok) setEdited({});
    });
  };

  return (
    <form onSubmit={save} className="grid max-w-4xl gap-12">
      <nav className="chips" aria-label="Разделы">
        {priceSections.map(({ id, title }) => (
          <a key={id} href={`#${id}`} className="chip">
            {title}
          </a>
        ))}
      </nav>
      {priceSections.map(({ id, title, things }) => (
        <section key={id} id={id} className="grid scroll-mt-8 gap-6" aria-labelledby={`${id}-title`}>
          <h2 id={`${id}-title`} className="t-3 m-0">
            {title}
          </h2>
          <div className="grid items-start gap-x-10 gap-y-8 md:grid-cols-2">
            {things.map(({ name, note, lines }) => (
              <fieldset key={name} className="m-0 min-w-0 border-0 p-0">
                <legend className="t-4 mb-2 p-0">{name}</legend>
                {note && <p className="small mb-3 mt-0">{note}</p>}
                {lines.map((line) => (
                  <PriceField
                    key={line.key}
                    line={line}
                    price={prices[line.key]}
                    typed={edited[line.key]}
                    disabled={isSaving}
                    onType={(typed) => type(line.key, typed)}
                  />
                ))}
              </fieldset>
            ))}
          </div>
        </section>
      ))}
      <div className="price-save">
        <p className={cn("m-0", result && !result.ok && "field-error")} role="status">
          {result?.message ?? (count ? `Изменено цен: ${count}` : "Изменений нет")}
        </p>
        <div className="flex gap-3">
          {count > 0 && (
            <button type="button" className="btn btn-2" disabled={isSaving} onClick={() => setEdited({})}>
              Отменить
            </button>
          )}
          <button type="submit" className="btn" disabled={!count || isWrong || isSaving}>
            {isSaving ? "Сохраняем" : "Сохранить"}
          </button>
        </div>
      </div>
    </form>
  );
}
