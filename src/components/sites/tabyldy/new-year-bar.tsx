import Link from "next/link";
import { NewYearClock } from "./new-year-clock";

export function NewYearBar() {
  return (
    <aside className="ny" aria-label="Новый год">
      <div className="ny-sky" aria-hidden>
        <span className="ny-snow" />
        <svg className="ny-hills" viewBox="0 0 1200 40" preserveAspectRatio="none">
          <path d="M0 40V30l70-9 50 6 90-17 60 11 80-15 70 14 90-7 80 9 100-19 70 16 90-9 80 11 90-15 70 12 80-7 70 9v20z" />
        </svg>
      </div>
      <div className="wrap ny-in">
        <NewYearClock />
        <span className="ny-note">Сертификат на гору можно прислать в WhatsApp</span>
        <Link className="ny-go" href="/podarki/sertifikat?variant=35">
          Подарить сертификат
        </Link>
      </div>
    </aside>
  );
}
