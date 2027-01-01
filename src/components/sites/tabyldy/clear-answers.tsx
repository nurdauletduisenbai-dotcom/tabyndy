"use client";

import { clearAnswers, useAnswer } from "./lib/stored-answers";

/** Appears once the visitor has typed or picked something that this browser remembers. */
export function ClearAnswers() {
  const [name] = useAnswer("name");
  const [who] = useAnswer("who");
  const [by] = useAnswer("by");
  const [when] = useAnswer("when");
  if (!name && !who && !by && !when) return null;
  return (
    <button type="button" className="link" onClick={clearAnswers}>
      Стереть мои ответы
    </button>
  );
}
