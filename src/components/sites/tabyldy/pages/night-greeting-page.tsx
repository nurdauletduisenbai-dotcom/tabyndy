"use client";

import dynamic from "next/dynamic";

/** Everything here depends on the visitor's name and the browser's 3D, so nothing is drawn on the server. */
const NightGreeting = dynamic(
  () => import("../iskra/night-greeting").then((module) => module.NightGreeting),
  { ssr: false, loading: () => <div className="dar-wait" /> },
);

export function NightGreetingPage() {
  return (
    <main className="flex-1">
      <NightGreeting />
    </main>
  );
}
