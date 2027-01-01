"use client";

import { useRef, useState } from "react";
import { peaks } from "../data/peaks";
import { type Pick, pickKey, pickName } from "../gora/pick";
import { readRoute, ROUTE_FILES } from "../stone/route-file";

const NO_ROUTE = "В файле нет точек маршрута. Подойдёт GPX, TCX или KML.";
const SIZE_NOTE = "В подарке гора 12 × 12 см, высота 7 см, на каменной плите.";

const formatHeight = (metres: number) => String(metres).replace(/\B(?=(\d{3})+$)/g, "\u00a0");

interface MountainPanelProps {
  pick: Pick;
  isBuilding: boolean;
  /** Why the mountain or the 3D view did not open. */
  problem: string | null;
  canContinue: boolean;
  /** Only the top is seen above the clouds. */
  isHidden: boolean;
  onPick: (pick: Pick) => void;
  onSearch: () => void;
  onContinue: () => void;
}

export function MountainPanel({
  pick,
  isBuilding,
  problem,
  canContinue,
  isHidden,
  onPick,
  onSearch,
  onContinue,
}: MountainPanelProps) {
  const file = useRef<HTMLInputElement>(null);
  const [isBadFile, setIsBadFile] = useState(false);
  const choose = (next: Pick) => {
    setIsBadFile(false);
    onPick(next);
  };
  const message = isBadFile ? NO_ROUTE : problem;
  const height = pick.kind === "place" ? `, ${formatHeight(pick.place.ele)} м` : "";

  return (
    <>
      <h2 className="t-3" aria-live="polite">
        {isBuilding ? "Строим гору" : "Какая гора твоя?"}
      </h2>
      <div className="chips dar-chips" role="group" aria-label="Гора">
        {pick.kind !== "place" && (
          <button type="button" className="chip" aria-pressed>
            <span className="max-w-48 truncate">{pick.kind === "track" ? pick.file.name : pick.name}</span>
          </button>
        )}
        {peaks.map((place) => (
          <button
            key={place.id}
            type="button"
            className="chip"
            aria-pressed={pickKey(pick) === place.id}
            onClick={() => choose({ kind: "place", place })}
          >
            {place.short}
          </button>
        ))}
      </div>
      <div className="dar-more">
        <button type="button" className="link" onClick={onSearch}>
          Найти другую
        </button>
        <button type="button" className="link" onClick={() => file.current?.click()}>
          Свой маршрут
        </button>
        <input
          ref={file}
          type="file"
          accept={ROUTE_FILES}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            event.target.value = "";
            if (chosen) readRoute(chosen).then(choose, () => setIsBadFile(true));
          }}
        />
      </div>
      {message && (
        <p className="field-error m-0" role="status">
          {message}
        </p>
      )}
      <p className="micro">
        {pickName(pick)}
        {isHidden ? `${height}. Это только верхушка.` : `. ${SIZE_NOTE}`}
      </p>
      <button type="button" className="btn btn-block" disabled={!canContinue} onClick={onContinue}>
        Хочу эту гору
      </button>
    </>
  );
}
