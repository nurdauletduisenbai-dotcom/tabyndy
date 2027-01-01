import Image from "next/image";
import Link from "next/link";
import type { Kit } from "./data/kits";
import { SoonBadge } from "./soon-badge";

export function KitTile({ kit, priority = false }: { kit: Kit; priority?: boolean }) {
  return (
    <Link href={`/nabory/${kit.slug}`} className="tile group">
      <div className="tile-ph">
        <Image
          src={kit.image}
          alt={kit.alt}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 33vw, 50vw"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
        <SoonBadge small className="absolute top-2 left-2 z-[2] md:top-4 md:left-4" />
      </div>
      <div className="grid gap-1">
        <h3 className="tile-name">{kit.title}</h3>
        <p className="small num m-0">Набор из кубиков · размытый макет</p>
      </div>
    </Link>
  );
}
