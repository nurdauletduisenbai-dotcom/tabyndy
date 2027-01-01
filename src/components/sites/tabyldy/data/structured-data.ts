import { LIVE_SITE, PHONE, WHATSAPP } from "../lib/links";
import { type Product, productGroups } from "./products";

const organization = {
  "@type": "Organization",
  "@id": `${LIVE_SITE}/#org`,
  name: "табылды",
  url: LIVE_SITE,
  logo: { "@type": "ImageObject", url: `${LIVE_SITE}/brand/logo-512.png`, width: 512, height: 512 },
};

/** Where the live site keeps a picture that lies in our `public/sites/tabyldy`. */
const pictureUrl = (path: string) => LIVE_SITE + path.replace("/sites/tabyldy", "");

const graph = (...items: object[]) => ({ "@context": "https://schema.org", "@graph": items });

/** The shop itself, described on every page. */
export const siteData = graph(
  {
    ...organization,
    alternateName: "tabyldy",
    description:
      "Персональные подарки с 3D-печатью: рельефы трасс, фигурки по фото, каменные вершины. Делаем в Алматы.",
    address: { "@type": "PostalAddress", addressLocality: "Алматы", addressCountry: "KZ" },
    areaServed: { "@type": "Country", name: "Казахстан" },
    contactPoint: [
      { url: WHATSAPP, telephone: PHONE.href.replace("tel:", "") },
      { url: "https://t.me/theirimshik" },
    ].map((contact) => ({
      "@type": "ContactPoint",
      contactType: "customer service",
      ...contact,
      availableLanguage: "ru",
    })),
  },
  {
    "@type": "WebSite",
    "@id": `${LIVE_SITE}/#website`,
    name: "табылды",
    url: LIVE_SITE,
    inLanguage: "ru",
    publisher: organization,
  },
);

export interface Crumb {
  name: string;
  path: string;
}

const breadcrumbs = (crumbs: Crumb[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: [{ name: "Главная", path: "" }, ...crumbs].map(({ name, path }, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name,
    item: `${LIVE_SITE}${path}`,
  })),
});

export const pageData = (crumbs: Crumb[]) => graph(breadcrumbs(crumbs));

/** A page whose things are not on sale yet, with the pages below it. */
export function soonPageData(name: string, crumb: Crumb, parts?: Crumb[]) {
  const url = `${LIVE_SITE}${crumb.path}`;
  return graph(
    {
      "@type": parts ? "CollectionPage" : "WebPage",
      "@id": `${url}#page`,
      name,
      url,
      hasPart: parts?.map((part) => ({
        "@type": "WebPage",
        name: part.name,
        url: `${LIVE_SITE}${part.path}`,
      })),
    },
    breadcrumbs([crumb]),
  );
}

interface Service {
  name: string;
  type: string;
  description?: string;
  path: string;
  /** Leave out when the service is offered in all of Kazakhstan. */
  onlyInAlmaty?: boolean;
  /** Page name in the breadcrumbs, when it differs, and the pages above it. */
  crumb?: string;
  parents?: Crumb[];
  /** Things companies order with names on them, at the price of a batch. */
  offers?: { name: string; items: BatchOffer[] };
}

interface BatchOffer {
  name: string;
  description: string;
  image: string;
  price: number;
  from: number;
}

export function serviceData(service: Service) {
  const { name, type, description, path, onlyInAlmaty, crumb = name, parents = [], offers } = service;
  const url = `${LIVE_SITE}${path}`;
  const almaty = { "@type": "City", name: "Алматы" };
  return graph(
    {
      "@type": "Service",
      "@id": `${url}#service`,
      name,
      serviceType: type,
      description,
      provider: organization,
      areaServed: onlyInAlmaty ? almaty : [almaty, { "@type": "Country", name: "Казахстан" }],
      url,
      ...(offers && {
        audience: { "@type": "BusinessAudience", name: "Компании" },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: offers.name,
          itemListElement: offers.items.map(({ price, from, image, ...item }) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Product", ...item, image: pictureUrl(image) },
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price,
              priceCurrency: "KZT",
              unitText: "шт",
              eligibleQuantity: { "@type": "QuantitativeValue", minValue: from },
            },
          })),
        },
      }),
    },
    breadcrumbs([...parents, { name: crumb, path }]),
  );
}

/** A list of products in the order they are shown. */
export const listData = (name: string, products: Product[], crumbs: Crumb[]) =>
  graph(
    {
      "@type": "ItemList",
      name,
      numberOfItems: products.length,
      itemListElement: products.map((product, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: product.name,
        url: `${LIVE_SITE}/podarki/${product.slug}`,
      })),
    },
    breadcrumbs(crumbs),
  );

export interface ArticleInfo {
  title: string;
  description: string;
  path: string;
  image: string;
  published: string;
  modified: string;
  /** The things it lists, each with its place in the article or its own page. */
  list?: Crumb[];
}

export const blogData = (name: string, description: string, articles: ArticleInfo[]) =>
  graph(
    {
      "@type": "Blog",
      "@id": `${LIVE_SITE}/blog#blog`,
      name,
      description,
      url: `${LIVE_SITE}/blog`,
      inLanguage: "ru",
      publisher: organization,
      blogPost: articles.map((article) => ({
        "@type": "BlogPosting",
        headline: article.title,
        url: `${LIVE_SITE}${article.path}`,
        datePublished: article.published,
        image: pictureUrl(article.image),
      })),
    },
    breadcrumbs([{ name: "Блог", path: "/blog" }]),
  );

export function articleData(article: ArticleInfo) {
  const { title, description, path, image, published, modified, list } = article;
  const url = `${LIVE_SITE}${path}`;
  return graph(
    {
      "@type": "Article",
      "@id": `${url}#article`,
      headline: title,
      description,
      image: [pictureUrl(image)],
      datePublished: published,
      dateModified: modified,
      inLanguage: "ru",
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      author: organization,
      publisher: organization,
    },
    breadcrumbs([
      { name: "Блог", path: "/blog" },
      { name: title, path },
    ]),
    ...(list
      ? [
          {
            "@type": "ItemList",
            name: title,
            numberOfItems: list.length,
            itemListOrder: "https://schema.org/ItemListOrderAscending",
            itemListElement: list.map((item, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: item.name,
              url: `${LIVE_SITE}${item.path}`,
            })),
          },
        ]
      : []),
  );
}

/** A product still being made is listed without a price or a photo. */
export function productData(product: Product) {
  const path = `/podarki/${product.slug}`;
  /** "/ шт от 50" is sold in batches of 50 and more. */
  const minimum = product.unit?.match(/от (\d+)/)?.[1];
  const url = `${LIVE_SITE}${path}`;
  return graph(
    {
      "@type": "Product",
      "@id": `${url}#product`,
      name: product.name,
      description: [product.short.replace(/\.?$/, "."), ...product.description].join(" "),
      url,
      sku: product.slug,
      category: productGroups.find(({ id }) => id === product.group)?.label,
      brand: { "@type": "Brand", name: "табылды" },
      ...(!product.soon && {
        image: [product.image, product.image2].filter((image) => image !== undefined).map(pictureUrl),
        offers: {
          "@type": "Offer",
          url,
          price: product.price,
          priceCurrency: "KZT",
          availability: "https://schema.org/MadeToOrder",
          itemCondition: "https://schema.org/NewCondition",
          seller: organization,
          eligibleQuantity: minimum && { "@type": "QuantitativeValue", minValue: Number(minimum) },
        },
      }),
    },
    breadcrumbs([
      { name: "Все подарки", path: "/podarki" },
      { name: product.name, path },
    ]),
  );
}

export const faqData = (items: { question: string; answer: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map(({ question, answer }) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text: answer },
  })),
});
