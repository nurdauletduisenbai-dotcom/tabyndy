import { cn } from "@/lib/utils";

interface SoonBadgeProps {
  /** Fits on a photo tile. */
  small?: boolean;
  className?: string;
}

export function SoonBadge({ small = false, className }: SoonBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-full border-[1.5px] border-line bg-paper font-semibold",
        small ? "h-7 gap-1.5 px-2.5 text-[0.8125rem]" : "h-8 gap-2 px-3 text-[0.875rem]",
        className,
      )}
    >
      <span className="route-dot" aria-hidden />
      Скоро
    </span>
  );
}
