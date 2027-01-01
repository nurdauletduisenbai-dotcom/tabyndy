import { SiteShell } from "@/components/sites/tabyldy/site-shell";

export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <SiteShell>{children}</SiteShell>;
}
