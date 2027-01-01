/** The mark of the video greeting. */
export function FlameIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden className="flex-none">
      <path
        d="M10.6 1.2c.5 3-.6 4.5-2.1 6.2C7 9.1 5 10.7 5 13.3 5 16.3 7.3 18.6 10 18.6s5-2.2 5-5.2c0-2.3-1.1-3.9-2.2-5.2-.2 1.2-.7 2-1.5 2.5.5-3.2.2-6.7-.7-9.5Z"
        fill="var(--route)"
      />
      <path
        d="M10.1 12c-1 1-1.9 1.9-1.9 3.3a1.9 1.9 0 0 0 3.8 0c0-1.3-.9-2.2-1.9-3.3Z"
        fill="var(--paper)"
      />
    </svg>
  );
}
