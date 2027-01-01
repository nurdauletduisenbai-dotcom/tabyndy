import { type RaceRoute, raceRoute } from "./race-routes";
import { sampleTime } from "./races";

const race = raceRoute("city-run-2026");

/** City Run Almaty 2026, the race in the homepage hero, over a sharper version of its map. */
export const cityRun: { route: RaceRoute; time: string } = {
  route: {
    ...race,
    map: race.map && { ...race.map, src: "/sites/tabyldy/img/route/map_city_run_hero.webp" },
  },
  time: sampleTime("city-run-2026"),
};
