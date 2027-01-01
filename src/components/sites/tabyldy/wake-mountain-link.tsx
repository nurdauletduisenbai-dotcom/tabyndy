import Link from "next/link";

/** Opens the page where a mountain is chosen in 3D and wakes up under a finger. */
export function WakeMountainLink() {
  return (
    <Link href="/iskra" className="btn btn-2 w-fit">
      Разбудить гору
    </Link>
  );
}
