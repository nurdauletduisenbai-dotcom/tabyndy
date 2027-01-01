import { BottomBar } from "./bottom-bar";
import { Finder } from "./finder/finder";
import { Hero } from "./hero/hero";
import { GiftWall } from "./sections/gift-wall";
import { GoraBand } from "./sections/gora-band";
import { HowToOrder } from "./sections/how-to-order";
import { Keyrings } from "./sections/keyrings";
import { MoreWays } from "./sections/more-ways";
import { Puzzles } from "./sections/puzzles";

export function HomePage() {
  return (
    <main className="flex-1">
      <Hero />
      <Finder />
      <GiftWall />
      <HowToOrder />
      <GoraBand />
      <Keyrings />
      <Puzzles />
      <MoreWays />
      <BottomBar href="#podbor" label="Подобрать подарок" />
    </main>
  );
}
