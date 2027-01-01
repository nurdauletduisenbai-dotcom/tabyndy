import Image from "next/image";
import Link from "next/link";
import { BottomBar } from "../bottom-bar";
import { articles } from "../data/articles";
import pages from "../data/page-metadata.json";
import { blogData } from "../data/structured-data";
import { JsonLd } from "../json-ld";

function Articles() {
  return (
    <div className="wrap">
      <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map(({ path, image, alt, title, description }) => (
          <li key={path}>
            <Link href={path} className="tile group">
              <div className="tile-ph">
                <Image
                  src={image}
                  alt={alt}
                  fill
                  priority
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              </div>
              <div className="grid gap-2">
                <p className="micro num">
                  <time dateTime="2026-11-17">17 ноября 2026</time> · 7 мин чтения
                </p>
                <h2 className="t-4 text-[1.375rem]">{title}</h2>
                <p className="small max-w-[44ch]">{description}</p>
                <span className="mt-1 text-[0.9375rem] font-semibold">
                  <span className="link">Читать</span>
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const structuredData = blogData("Блог Magic Puzzle", pages["/blog"].description, articles);

export function BlogPage() {
  return (
    <main className="flex-1 pb-16 md:pb-24">
      <JsonLd data={structuredData} />
      <div className="wrap grid gap-4 pt-10 pb-10 md:pt-16 md:pb-14">
        <h1 className="t-1 max-w-[14ch]">
          Как выбрать <span className="accent">подарок.</span>
        </h1>
        <p className="lead">
          Подборки по поводам и бюджетам. Наши вещи и то, чего мы не делаем, но советуем.
        </p>
      </div>
      <Articles />
      <BottomBar href="/podbor" label="Подобрать подарок" />
    </main>
  );
}
