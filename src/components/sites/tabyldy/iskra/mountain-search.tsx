"use client";

import { useEffect, useState } from "react";
import type { Pick } from "../gora/pick";
import { whatsappWith } from "../lib/links";
import { type ListedPeak, loadPeaks, MIN_QUERY, searchWords } from "../stone/peak-list";

const MAX_SHOWN = 5;

interface MountainSearchProps {
  onPick: (pick: Pick) => void;
  onBack: () => void;
}

export function MountainSearch({ onPick, onBack }: MountainSearchProps) {
  const [text, setText] = useState("");
  /** null while the list is loading. */
  const [peaks, setPeaks] = useState<ListedPeak[] | null>(null);

  useEffect(() => {
    let isGone = false;
    loadPeaks().then(
      (list) => !isGone && setPeaks(list),
      () => !isGone && setPeaks([]),
    );
    return () => {
      isGone = true;
    };
  }, []);

  const query = searchWords(text);
  const shown =
    query.length < MIN_QUERY
      ? (peaks ?? [])
      : (peaks ?? [])
          .filter(({ words }) => words.includes(query))
          .sort((a, b) => Number(b.words.startsWith(query)) - Number(a.words.startsWith(query)));

  return (
    <>
      <div className="field">
        <label htmlFor="iskra-peak">Название вершины</label>
        <input
          id="iskra-peak"
          autoFocus
          value={text}
          placeholder="Кумбель, Абая, Монблан"
          autoComplete="off"
          enterKeyHint="search"
          onChange={(event) => setText(event.target.value)}
        />
      </div>
      <ul className="dar-list" aria-live="polite">
        {shown.slice(0, MAX_SHOWN).map(({ name, lat, lon, ele }) => (
          <li key={`${lat},${lon}`}>
            <button type="button" onClick={() => onPick({ kind: "peak", name, lat, lon, ele })}>
              <span>{name}</span>
              <span className="num text-ink-2">{ele} м</span>
            </button>
          </li>
        ))}
        {peaks && !shown.length && (
          <li className="grid gap-2 py-3">
            <p className="small">{text.trim()}: в списке пока нет. Напишите нам, соберём её вручную.</p>
            <a
              className="link w-fit py-2 font-medium"
              href={whatsappWith(`Здравствуйте! Хочу подарить гору, которой нет в списке: ${text.trim()}`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              Написать в WhatsApp
            </a>
          </li>
        )}
      </ul>
      <button type="button" className="btn btn-2 btn-block" onClick={onBack}>
        Назад
      </button>
    </>
  );
}
