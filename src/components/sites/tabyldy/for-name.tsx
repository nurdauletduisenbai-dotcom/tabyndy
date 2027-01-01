"use client";

import { cn } from "@/lib/utils";
import { useAnswer } from "./lib/stored-answers";

/** "для Айгерим", once the visitor has told us the name. */
export function ForName({ className }: { className?: string }) {
  const [name] = useAnswer("name");
  return name ? <span className={cn("micro", className)}>для {name}</span> : null;
}
