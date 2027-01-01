"use client";

import { type DragEvent, type KeyboardEvent, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { MAX_FILE_MB, MAX_FILES } from "./order-limits";

interface FileDropProps {
  files: File[];
  accept: string;
  onChange: (files: File[]) => void;
}

export function FileDrop({ files, accept, onChange }: FileDropProps) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [problem, setProblem] = useState("");

  const add = (list: FileList | null) => {
    const added = Array.from(list ?? []).filter(({ size }) => size > 0);
    const tooBig = added.filter(({ size }) => size > MAX_FILE_MB * 1024 * 1024);
    const all = [...files, ...added.filter((file) => !tooBig.includes(file))];
    const problems = [
      tooBig.length > 0 &&
        `${tooBig.map(({ name }) => `«${name}»`).join(", ")} больше ${MAX_FILE_MB} МБ. Пришлите в чат.`,
      all.length > MAX_FILES && `Сюда помещается ${MAX_FILES} файлов. Остальные пришлите в чат.`,
    ];
    setProblem(problems.filter(Boolean).join(" "));
    onChange(all.slice(0, MAX_FILES));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.target !== event.currentTarget || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    input.current?.click();
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    add(event.dataTransfer.files);
  };

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        className={cn(
          "grid min-h-24 place-items-center rounded-tile border-[1.5px] border-dashed p-4 text-center text-[0.9375rem] transition-colors",
          over ? "border-route bg-route-tint" : "border-line",
        )}
        onClick={() => input.current?.click()}
        onKeyDown={onKeyDown}
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        {files.length === 0 ? (
          <span>
            Нажмите или перетащите сюда.
            <br />
            <span className="micro">
              До {MAX_FILES} файлов, каждый до {MAX_FILE_MB} МБ. Можно прислать позже, в чат.
            </span>
          </span>
        ) : (
          <ul className="grid w-full gap-1 text-left">
            {files.map((file, index) => (
              <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-3">
                <span className="truncate">{file.name}</span>
                <button
                  type="button"
                  className="micro link flex-none"
                  onClick={(event) => {
                    event.stopPropagation();
                    onChange(files.filter((_, i) => i !== index));
                  }}
                >
                  Убрать
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <input
        ref={input}
        type="file"
        multiple
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          add(event.target.files);
          event.target.value = "";
        }}
      />
      {problem && (
        <span className="field-error" role="status">
          {problem}
        </span>
      )}
    </>
  );
}
