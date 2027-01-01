import type { Metadata, Viewport } from "next";
import "./globals.css";

const title = "табылды · нашлось. Подарки для одного человека";
const description =
  "Рельеф трассы марафона с именем и временем, фигурка по фото, каменная вершина с треком. Делаем в Алматы для одного человека. Превью до печати, оплата Kaspi.";

export const metadata: Metadata = {
  // Social networks need full image addresses: set SITE_URL to the domain when building for the web.
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title,
  description,
  openGraph: {
    title,
    description,
    siteName: "табылды",
    locale: "ru_KZ",
    type: "website",
    images: [{ url: "/sites/tabyldy/og-default.png", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#eceef0",
  colorScheme: "light",
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body className="flex min-h-svh flex-col">{children}</body>
    </html>
  );
}
