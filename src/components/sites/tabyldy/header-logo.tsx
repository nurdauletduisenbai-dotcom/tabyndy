"use client";

import Link from "next/link";
import { useState } from "react";
import { Logo } from "./logo";

/** The header logo. While `folded` only the piece is left; the name returns under the pointer. */
export function HeaderLogo({ folded }: { folded: boolean }) {
  const [active, setActive] = useState(false);

  return (
    <Link
      href="/"
      aria-label="Magic Puzzle, на главную"
      className="-m-2 block flex-none p-2"
      onPointerEnter={(event) => event.pointerType === "mouse" && setActive(true)}
      onPointerLeave={() => setActive(false)}
      onFocus={(event) => event.currentTarget.matches(":focus-visible") && setActive(true)}
      onBlur={() => setActive(false)}
    >
      <Logo collapsed={folded && !active} className="text-[1rem] sm:text-[1.125rem]" />
    </Link>
  );
}
