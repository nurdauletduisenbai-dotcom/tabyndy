import Link from "next/link";
import { getProduct } from "../data/products";
import { GUARANTEE } from "../lib/links";

export function KeyringDetails({ slug }: { slug: string }) {
  return (
    <div className="mt-14 grid gap-8 border-t border-line pt-10 md:grid-cols-[5fr_7fr] md:gap-x-[clamp(2rem,5vw,5rem)]">
      <h2 className="t-3 m-0">Что внутри.</h2>
      <div className="grid max-w-[60ch] gap-4">
        {getProduct(slug).description.map((paragraph) => (
          <p key={paragraph} className="m-0">
            {paragraph}
          </p>
        ))}
        <p className="small m-0">{GUARANTEE}</p>
        <Link href="/brelki" className="link w-fit">
          Все брелоки
        </Link>
      </div>
    </div>
  );
}
