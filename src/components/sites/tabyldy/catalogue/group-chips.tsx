"use client";

import Link from "next/link";
import {
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { formatDay } from "../lib/dates";
import { type Point, RouteLine } from "../route-line";
import { type Filters, groups } from "./filters";

const ALL = "all";
const LINE_TOP = 10;
const LINE_MARGIN = 20;
/** Fonts and images still move the chips a little after the first paint. */
const REMEASURE_MS = [400, 1400];

interface Line {
  width: number;
  height: number;
  points: Point[];
}

interface GroupChipsProps {
  ref: RefObject<HTMLDivElement | null>;
  filters: Filters;
  /** The date the visitor named earlier, if it is still ahead. */
  due: Date | null;
  onChange: (patch: Partial<Filters>) => void;
}

/** The bar that sticks to the top: product groups with the orange line leading to the chosen one. */
export function GroupChips({ ref: bar, filters, due, onChange }: GroupChipsProps) {
  const row = useRef<HTMLDivElement>(null);
  const [line, setLine] = useState<Line | null>(null);
  const active = filters.group ?? ALL;
  const hasDue = !!due;

  const measure = useCallback(() => {
    const chip = row.current?.querySelector(`[data-chip="${active}"]`);
    if (!bar.current || !row.current || !chip) return;
    const barBox = bar.current.getBoundingClientRect();
    const rowBox = row.current.getBoundingClientRect();
    const chipBox = chip.getBoundingClientRect();
    const middle = chipBox.left + chipBox.width / 2;
    const x = Math.min(Math.max(middle, rowBox.left + LINE_MARGIN), rowBox.right - LINE_MARGIN) - barBox.left;
    setLine({
      width: barBox.width,
      height: barBox.height,
      points: [
        [0, LINE_TOP],
        [x, LINE_TOP],
        [x, chipBox.top - barBox.top - 1],
      ],
    });
  }, [bar, active]);

  useLayoutEffect(() => {
    measure();
    const observer = new ResizeObserver(measure);
    if (bar.current) observer.observe(bar.current);
    const chips = row.current;
    chips?.addEventListener("scroll", measure, { passive: true });
    void document.fonts?.ready.then(measure);
    const timers = REMEASURE_MS.map((delay) => window.setTimeout(measure, delay));
    return () => {
      observer.disconnect();
      chips?.removeEventListener("scroll", measure);
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [bar, measure, hasDue]);

  useEffect(() => {
    const center = () => {
      const chip = row.current?.querySelector(`[data-chip="${active}"]`);
      if (!row.current || !chip) return;
      const rowBox = row.current.getBoundingClientRect();
      const chipBox = chip.getBoundingClientRect();
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      row.current.scrollTo({
        left: row.current.scrollLeft + chipBox.left - rowBox.left - (rowBox.width - chipBox.width) / 2,
        behavior: still ? "auto" : "smooth",
      });
    };
    center();
    if (document.fonts?.status === "loading") void document.fonts.ready.then(center);
  }, [active, hasDue]);

  return (
    <div ref={bar} className="sticky top-(--header-h) z-20 bg-paper/95 backdrop-blur-md">
      {line && <RouteLine {...line} ring={false} draw="mount" delay={0.2} className="absolute top-0 left-0" />}
      <div className="wrap pt-6 pb-3">
        <div ref={row} className="chips chips-scroll md:flex-wrap" role="group" aria-label="Что показать">
          {due && (
            <button
              type="button"
              className="chip"
              aria-pressed={filters.inTime}
              onClick={() => onChange({ inTime: !filters.inTime })}
            >
              Успеем к {formatDay(due)}
            </button>
          )}
          <button
            type="button"
            className="chip"
            data-chip={ALL}
            aria-pressed={!filters.group}
            onClick={() => onChange({ group: null })}
          >
            Все
          </button>
          {groups.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className="chip"
              data-chip={id}
              aria-pressed={filters.group === id}
              onClick={() => onChange({ group: filters.group === id ? null : id })}
            >
              {label}
            </button>
          ))}
          <Link href="/kompaniyam" className="chip">
            Клубам и компаниям
          </Link>
        </div>
      </div>
    </div>
  );
}
