"use client";

import { NAME_MAX, SAMPLE_NAME, useAnswer } from "../lib/stored-answers";

/** The name to put on the gift. Remembered for the whole site. */
export function NameField({ label }: { label: string }) {
  const [name, setName] = useAnswer("name");
  return (
    <div className="field field-lg max-w-[420px]">
      <label htmlFor="product-name">{label}</label>
      <input
        id="product-name"
        value={name}
        placeholder={SAMPLE_NAME}
        maxLength={NAME_MAX}
        autoComplete="off"
        autoCapitalize="words"
        enterKeyHint="done"
        onChange={(event) => setName(event.target.value)}
      />
    </div>
  );
}
