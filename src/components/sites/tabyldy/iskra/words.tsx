import { Fragment } from "react";

const WORD_MS = 85;
const LINE_MS = 1900;

interface WordsProps {
  text: string;
  /** Pause before the first word, in milliseconds. */
  wait?: number;
}

/** A headline that arrives word by word, line after line. */
export function Words({ text, wait = 0 }: WordsProps) {
  return (
    <h2 className="dar-big">
      {text.split("\n").map((line, row) => (
        <span key={line} className="dar-line">
          {line.split(" ").map((word, i) => (
            <Fragment key={i}>
              {i > 0 && " "}
              <span
                className="dar-word"
                style={{ animationDelay: `${wait + LINE_MS * row + WORD_MS * i}ms` }}
              >
                {word}
              </span>
            </Fragment>
          ))}
        </span>
      ))}
    </h2>
  );
}
