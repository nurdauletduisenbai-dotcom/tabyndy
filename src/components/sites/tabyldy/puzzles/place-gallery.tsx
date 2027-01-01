import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useState } from "react";
import { type PlaceGroup, places } from "./places";

const FILTERS: { id: PlaceGroup | "all"; label: string }[] = [
  { id: "all", label: "Все" },
  { id: "kz", label: "Казахстан" },
  { id: "gory", label: "Горы мира" },
  { id: "goroda", label: "Города" },
];

interface PlaceGalleryProps {
  currentId: string;
  onChoose: (id: string) => void;
}

/** Ready places: choosing one puts it on the stage above. */
export function PlaceGallery({ currentId, onChoose }: PlaceGalleryProps) {
  const still = useReducedMotion();
  const [filter, setFilter] = useState<PlaceGroup | "all">("all");
  const shown = places.filter(({ groups }) => filter === "all" || groups.includes(filter));

  return (
    <section id="mesta" className="section" aria-labelledby="places-h">
      <div className="wrap grid gap-7 md:gap-9">
        <div className="grid gap-5 md:flex md:items-end md:justify-between">
          <div className="grid gap-2">
            <h2 id="places-h" className="t-2 m-0">
              Другие места.
            </h2>
            <p className="m-0 text-ink-2">Нажмите на место, и оно соберётся в 3D. Настройки останутся ваши.</p>
          </div>
          <div className="chips" role="group" aria-label="Какие места показать">
            {FILTERS.map(({ id, label }) => (
              <button key={id} type="button" className="chip" aria-pressed={filter === id} onClick={() => setFilter(id)}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <ul className="pz-places">
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.map(({ id, name, fact }) => (
              <motion.li
                key={id}
                layout={!still}
                initial={{ opacity: 0, scale: still ? 1 : 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: still ? 1 : 0.94 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              >
                <button
                  type="button"
                  className="pz-place"
                  aria-pressed={id === currentId}
                  onClick={() => onChoose(id)}
                >
                  <span className="pz-place-picture">
                    <Image
                      src={`/sites/tabyldy/puzzles/${id}-3d.webp`}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 280px, (min-width: 640px) 33vw, 50vw"
                    />
                    <span className="pz-place-tag" aria-hidden>
                      {id === currentId ? "Сейчас в 3D" : "Посмотреть в 3D"}
                    </span>
                  </span>
                  <span className="t-4">{name}</span>
                  <span className="small">{fact}</span>
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <p className="micro m-0">
          Рельеф взят с открытых карт высот, дома и улицы: ©{" "}
          <a className="link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
            OpenStreetMap
          </a>
          . Высота увеличена, чтобы её было видно. Мелкие детали уточним на превью.
        </p>
      </div>
    </section>
  );
}
