"use client";

import { AnimatePresence, motion, useReducedMotion, type Variants } from "motion/react";
import { cn } from "@/lib/utils";

const IN_EASE = [0.2, 0.8, 0.2, 1] as const;
const OUT_EASE = [0.55, 0, 0.7, 0.4] as const;

const roll = (index: number): Variants => ({
  below: { y: "0.95em", opacity: 0 },
  in: { y: 0, opacity: 1, transition: { duration: 0.52, ease: IN_EASE, delay: 0.08 + 0.035 * index } },
  above: { y: "-0.9em", opacity: 0, transition: { duration: 0.34, ease: OUT_EASE, delay: 0.022 * index } },
});

const fade: Variants = {
  below: { opacity: 0 },
  in: { opacity: 1, transition: { duration: 0.15 } },
  above: { opacity: 0, transition: { duration: 0.15 } },
};

/** Text that rolls out upwards, letter by letter, while its replacement rolls in from below. */
export function RollingText({ text, className }: { text: string; className?: string }) {
  const still = useReducedMotion();
  return (
    <span className={cn("roll", className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={text} className="roll-w" aria-hidden initial="below" animate="in" exit="above">
          {Array.from(text).map((letter, index) => (
            <motion.span key={index} className="inline-block" variants={still ? fade : roll(index)}>
              {letter === " " ? "\u00a0" : letter}
            </motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
      <span className="sr-only">{text}</span>
    </span>
  );
}
