import type { KeyboardEvent } from "react";

const STEP: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** Arrow keys move through, and select, the role="radio" buttons of a radiogroup. */
export function moveRadioWithArrows(event: KeyboardEvent<HTMLElement>) {
  const step = STEP[event.key];
  if (!step) return;
  event.preventDefault();
  const radios = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]'));
  const current = radios.findIndex((radio) => radio === document.activeElement);
  const next = radios[(current + step + radios.length) % radios.length];
  next?.focus();
  next?.click();
}
