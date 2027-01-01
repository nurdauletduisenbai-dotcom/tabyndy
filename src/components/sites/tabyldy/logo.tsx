import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { PuzzlePiece } from "./puzzles/puzzle-piece";

const LINES = ["Magic", "Puzzle"];

interface LogoProps {
  /** Pulls the name into the piece and leaves the piece alone. */
  collapsed?: boolean;
  className?: string;
}

/** The Magic Puzzle sign with the name in two lines. Its size follows the font size. */
export function Logo({ collapsed = false, className }: LogoProps) {
  return (
    <span
      role="img"
      aria-label="Magic Puzzle"
      data-collapsed={collapsed || undefined}
      className={cn("logo", className)}
    >
      <PuzzlePiece className="logo-piece" />
      <span aria-hidden className="logo-name">
        {LINES.map((line) => (
          <span key={line} className="block whitespace-nowrap">
            {Array.from(line, (letter, index) => (
              <span key={index} className="logo-letter" style={{ "--i": index } as CSSProperties}>
                {letter}
              </span>
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}
