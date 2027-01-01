"use client";

import Link from "next/link";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { recipientDative, recipients, type RecipientId } from "../data/occasions";
import { formatDay, parseIso, plural } from "../lib/dates";
import { useAnswer } from "../lib/stored-answers";
import { useToday } from "../lib/use-today";
import { type Filters, noFilters, priceRanges, selectProducts, sortings } from "./filters";
import { GroupChips } from "./group-chips";
import { useFilters } from "./use-filters";

const things = (count: number) => plural(count, "вещь", "вещи", "вещей");

const scrollBehavior = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

interface PickProps {
  label: string;
  /** What the select says when nothing is chosen. */
  empty: string;
  value: string | null;
  options: { id: string; label: string }[];
  onPick: (id: string | null) => void;
  highlight?: boolean;
}

function Pick({ label, empty, value, options, onPick, highlight = true }: PickProps) {
  return (
    <label className="catalogue-pick">
      <span>{label}</span>
      <select
        value={value ?? ""}
        data-on={(highlight && !!value) || undefined}
        onChange={(event) => onPick(event.target.value || null)}
      >
        <option value="">{empty}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function NothingFound({ due, onReset }: { due: Date | null; onReset: () => void }) {
  return (
    <div className="grid max-w-[44ch] gap-4 py-16">
      <h2 className="t-3">
        {due ? `К ${formatDay(due)} из этого ничего не успеем.` : "Таких вещей пока нет."}
      </h2>
      <p className="text-ink-2">
        {due
          ? "Снимите дату или подарите сертификат на сумму: пришлём в день оплаты, пн–сб 10:00–19:00."
          : "Измените цену или группу. Или опишите, что ищете, сделаем на заказ."}
      </p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="button" className="btn" onClick={onReset}>
          {due ? "Показать без даты" : "Показать все"}
        </button>
        <Link href={due ? "/podarki/sertifikat" : "/na-zakaz"} className="link text-[0.9375rem]">
          {due ? "Сертификат" : "На заказ"}
        </Link>
      </div>
    </div>
  );
}

/** All products with filters. The tiles come ready from the server, by product address. */
export function Catalogue({ tiles }: { tiles: Record<string, ReactNode> }) {
  const [filters, setFilters] = useFilters();
  const [by] = useAnswer("by");
  const today = useToday();
  const bar = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);

  const answered = parseIso(by);
  const offeredDue = answered && today && answered >= today ? answered : null;
  const due = filters.inTime ? offeredDue : null;
  const { list, askInChat } = selectProducts(filters, due, today);
  const { group, who, price, sort } = filters;
  const isFiltered = !!(group || who || price || due);

  // Tiles settle in one by one after a filter changes, but not on the first view.
  const view = [group, who, price, sort, due && by].join("|");
  const [firstView] = useState(view);
  const [changed, setChanged] = useState(false);
  if (!changed && view !== firstView) setChanged(true);

  // Bring the start of the new list back into view.
  const byVisitor = useRef(false);
  useEffect(() => {
    if (!byVisitor.current || !bar.current || !grid.current) return;
    byVisitor.current = false;
    const top = grid.current.getBoundingClientRect().top;
    // The chips stick below the header.
    const clear = parseFloat(getComputedStyle(bar.current).top) + bar.current.offsetHeight;
    if (top < clear) {
      window.scrollTo({ top: window.scrollY + top - clear, behavior: scrollBehavior() });
    }
  }, [view]);

  const change = (patch: Partial<Filters>) => {
    byVisitor.current = true;
    setFilters({ ...filters, ...patch });
  };

  return (
    <>
      <GroupChips ref={bar} filters={filters} due={offeredDue} onChange={change} />
      <div className="wrap pt-4">
        <div className="catalogue-tools">
          <Pick
            label="Кому"
            empty="всем"
            value={who}
            options={(Object.keys(recipients) as RecipientId[]).map((id) => ({
              id,
              label: recipientDative(id),
            }))}
            onPick={(id) => change({ who: id as RecipientId | null })}
          />
          <Pick
            label="Цена"
            empty="любая"
            value={price}
            options={priceRanges}
            onPick={(id) => change({ price: id })}
          />
          <Pick
            label="Порядок"
            empty="обычный"
            value={sort}
            options={sortings}
            onPick={(id) => change({ sort: id })}
            highlight={false}
          />
          <p className="catalogue-count" aria-live="polite">
            <span className="num">{list.length}</span> {things(list.length)}
          </p>
          {isFiltered && (
            <button type="button" className="link text-[0.9375rem]" onClick={() => change(noFilters)}>
              Показать все
            </button>
          )}
        </div>
      </div>
      <div ref={grid} className="wrap pt-7">
        {list.length > 0 ? (
          <ul
            key={view}
            className="m-0 grid list-none grid-cols-2 gap-x-4 gap-y-10 p-0 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4"
          >
            {list.map(({ slug }, index) => (
              <li
                key={slug}
                className={changed ? "catalogue-settle" : undefined}
                style={{ "--i": index } as CSSProperties}
              >
                {tiles[slug]}
              </li>
            ))}
          </ul>
        ) : (
          <NothingFound due={due} onReset={() => change(due ? { inTime: false } : noFilters)} />
        )}
        {askInChat > 0 && (
          <p className="mt-10 text-ink-2">
            Ещё {askInChat} {things(askInChat)}: срок скажем в чате.{" "}
            <button type="button" className="link text-ink" onClick={() => change({ inTime: false })}>
              Показать без даты
            </button>
          </p>
        )}
      </div>
    </>
  );
}
