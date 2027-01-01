"use client";

import { type KeyboardEvent, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { Pick } from "../gora/pick";
import { findPeaks, type ListedPeak, loadPeaks, MIN_QUERY, searchWords } from "./peak-list";

/** Finds a peak by name; works with the arrow keys like any combobox. */
export function PeakSearch({ onPick }: { onPick: (pick: Pick) => void }) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [peaks, setPeaks] = useState<ListedPeak[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(0);

  const query = searchWords(text);
  const found = findPeaks(peaks, query);
  const isListShown = isOpen && query.length >= MIN_QUERY && peaks.length > 0;

  const load = () => {
    loadPeaks().then(setPeaks, () => {
      // No connection: the next letter tries again.
    });
  };

  const choose = ({ name, lat, lon, ele }: ListedPeak) => {
    onPick({ kind: "peak", name, lat, lon, ele });
    setText("");
    setIsOpen(false);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") setIsOpen(false);
    if (!found.length) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      setActive((active + step + found.length) % found.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(found[Math.min(active, found.length - 1)]);
    }
  };

  return (
    <div
      ref={root}
      className="field relative"
      onBlur={(event) => !root.current?.contains(event.relatedTarget) && setIsOpen(false)}
    >
      <label htmlFor={id}>Другая вершина</label>
      <input
        id={id}
        value={text}
        placeholder="Кумбель, Абая, Монблан"
        autoComplete="off"
        role="combobox"
        aria-expanded={isListShown}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={isListShown && found[active] ? `${id}-${active}` : undefined}
        onFocus={() => {
          load();
          setIsOpen(true);
        }}
        onChange={(event) => {
          setText(event.target.value);
          if (!peaks.length) load();
          setActive(0);
          setIsOpen(true);
        }}
        onKeyDown={onKeyDown}
      />
      {isListShown && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label="Вершины"
          className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-tile border border-line bg-paper py-1 shadow-[0_12px_32px_rgba(20,23,26,0.14)]"
        >
          {found.map((peak, index) => (
            <li
              key={`${peak.lat},${peak.lon}`}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === active}
              tabIndex={-1}
              className={cn(
                "flex min-h-11 cursor-pointer items-center justify-between gap-4 px-4 text-[0.9375rem]",
                index === active && "bg-plaster",
              )}
              onPointerEnter={() => setActive(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(peak)}
            >
              <span>{peak.name}</span>
              <span className="num text-ink-2">{peak.ele} м</span>
            </li>
          ))}
          {!found.length && (
            <li className="px-4 py-3 text-[0.9375rem] text-ink-2">
              Такой вершины в списке нет. Напишите нам, найдём.
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
