import type { Metadata } from "next";
import { NotFoundPage } from "@/components/sites/tabyldy/pages/not-found-page";
import { SiteShell } from "@/components/sites/tabyldy/site-shell";

export const metadata: Metadata = { title: "Страница не найдена · Magic Puzzle" };

export default function NotFound() {
  return (
    <SiteShell>
      <NotFoundPage />
    </SiteShell>
  );
}
