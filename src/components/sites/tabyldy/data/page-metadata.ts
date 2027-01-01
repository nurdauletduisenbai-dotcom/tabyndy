import type { Metadata } from "next";
import { fillPrices } from "./prices";
import pages from "./page-metadata.json";

interface PageInfo {
  title: string;
  description: string;
  /** Picture for messengers and social networks; the common one when missing. */
  image?: string;
  imageAlt?: string;
  type?: string;
}

const DEFAULT_IMAGE = { url: "/sites/tabyldy/og-default.png", width: 1200, height: 630 };

export type PagePath = keyof typeof pages;

/** `price` goes in place of "{{price}}" in the description. */
export function pageMetadata(path: string, price?: string): Metadata {
  const info = (pages as Record<string, PageInfo | undefined>)[path];
  if (!info) throw new Error(`No metadata for ${path}`);
  const { title, image, imageAlt, type } = info;
  const description = fillPrices(info.description, price);
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      siteName: "Magic Puzzle",
      locale: "ru_KZ",
      type: type === "article" ? "article" : "website",
      images: [image ? { url: image, alt: imageAlt } : DEFAULT_IMAGE],
    },
  };
}
