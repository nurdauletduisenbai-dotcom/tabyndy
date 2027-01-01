import type { Metadata } from "next";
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

export function pageMetadata(path: string): Metadata {
  const info = (pages as Record<string, PageInfo | undefined>)[path];
  if (!info) throw new Error(`No metadata for ${path}`);
  const { title, description, image, imageAlt, type } = info;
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
