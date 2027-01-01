"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/** One word with a dot, stamped above the finder's results and on an accepted order. */
export function FoundMark({ word, size }: { word: string; size: "large" | "medium" }) {
  const still = useReducedMotion();
  return (
    <motion.span
      role="img"
      aria-label={`${word}.`}
      className={cn(
        "display-type inline-flex items-baseline leading-none font-bold tracking-[var(--tr-head)]",
        size === "large" ? "text-[length:var(--fs-1)]" : "text-[length:var(--fs-3)]",
      )}
      initial={still ? { opacity: 0 } : { scale: 1.08, opacity: 0 }}
      animate={still ? { opacity: 1 } : { scale: 1, opacity: 1 }}
      transition={{ duration: still ? 0.15 : 0.24, ease: "easeOut" }}
    >
      <span aria-hidden>{word}</span>
      <motion.span
        aria-hidden
        className="ml-[0.06em] inline-block size-[0.2em] rounded-full bg-route"
        initial={still ? false : { scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ duration: 0.24, ease: [0.34, 1.56, 0.64, 1], delay: 0.18 }}
      />
    </motion.span>
  );
}
