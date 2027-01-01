"use client";

import Link from "next/link";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { formatPrice, getProduct, products } from "../data/products";
import { NAME_MAX, useAnswer } from "../lib/stored-answers";
import { useOrder } from "../order/order-context";
import { PriceLine } from "../price-line";
import { RollingText } from "../rolling-text";
import { RouteLine } from "../route-line";
import { SceneView } from "./hero-scenes";
import { personFor, sampleNames, scenes } from "./scenes";
import { useHeroRoute } from "./use-hero-route";

const SCENE_MS = 3200;
const SCENE_SETTLE_MS = 720;
const SWIPE_PX = 44;

const lowestPrice = () =>
  formatPrice({
    price: Math.min(
      ...products.filter(({ group }) => group !== "cert" && group !== "b2b").map(({ price }) => price),
    ),
  });

/** True once the page has fully loaded; the four hidden scenes wait for it. */
function useWindowLoaded() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const onLoad = () => setLoaded(true);
    if (document.readyState === "complete") {
      const timer = window.setTimeout(onLoad, 0);
      return () => window.clearTimeout(timer);
    }
    window.addEventListener("load", onLoad, { once: true });
    return () => window.removeEventListener("load", onLoad);
  }, []);
  return loaded;
}

export function Hero() {
  const still = !!useReducedMotion();
  const order = useOrder();
  const [name, setName] = useAnswer("name");
  const [recipient] = useAnswer("who");
  const [sceneIndex, setSceneIndex] = useState(0);
  const [pickedPerson, setPickedPerson] = useState<number | null>(null);
  const [touched, setTouched] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const loaded = useWindowLoaded();

  const swipeFrom = useRef<{ x: number; y: number } | null>(null);

  const scene = scenes[sceneIndex];
  const person = touched ? (pickedPerson ?? personFor(recipient) ?? scene.person) : scene.person;
  const product = getProduct(scene.product);
  const shownName = name || sampleNames[person];
  const { route, section, stage, chips, headline } = useHeroRoute(
    sceneIndex,
    shownName,
    still ? 160 : SCENE_SETTLE_MS,
  );

  const stop = () => setTouched(true);
  const show = (index: number) => {
    stop();
    setSceneIndex((index + scenes.length) % scenes.length);
  };
  const orderShown = () => {
    stop();
    order.open({ product: product.slug });
  };

  const paused = touched || still || !onScreen;
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setSceneIndex((index) => (index + 1) % scenes.length);
    }, SCENE_MS);
    return () => window.clearInterval(timer);
  }, [paused]);

  useEffect(() => {
    if (!section.current) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(section.current);
    return () => observer.disconnect();
  }, [section]);

  // Keep the active chip centred in the scrolling row on phones.
  useEffect(() => {
    const row = chips.current;
    const chip = row?.children[sceneIndex];
    if (!row || !chip) return;
    const rowBox = row.getBoundingClientRect();
    const chipBox = chip.getBoundingClientRect();
    row.scrollTo({
      left: row.scrollLeft + chipBox.left - rowBox.left - (rowBox.width - chipBox.width) / 2,
      behavior: still ? "auto" : "smooth",
    });
  }, [chips, sceneIndex, still]);

  const onSwipeEnd = (event: PointerEvent) => {
    const from = swipeFrom.current;
    swipeFrom.current = null;
    if (!from) return;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > 1.3 * Math.abs(dy)) show(sceneIndex + (dx < 0 ? 1 : -1));
  };

  const scenePosition = (index: number) => {
    if (index === sceneIndex) return "active";
    return index < sceneIndex ? "before" : "after";
  };

  return (
    <section ref={section} className="hero" data-scene={scene.key} aria-label="Подарок с именем">
      <div className="hero-bg" aria-hidden>
        <div className="hero-oak" />
        <div className="hero-linen" />
        <div className="hero-light">
          <div className="hero-win" />
        </div>
      </div>

      <div
        ref={stage}
        className="hero-stage"
        onPointerDown={(event) => {
          swipeFrom.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerUp={onSwipeEnd}
        onPointerCancel={() => {
          swipeFrom.current = null;
        }}
      >
        {scenes.map(
          ({ key }, index) =>
            (loaded || index === sceneIndex) && (
              <div
                key={key}
                className="hero-scene"
                data-scene-pos={scenePosition(index)}
                data-kind={key}
                aria-hidden={index !== sceneIndex}
              >
                <SceneView scene={key} name={shownName} />
              </div>
            ),
        )}
      </div>

      {route && (
        <RouteLine
          width={route.width}
          height={route.height}
          points={route.points}
          weight={3}
          draw="mount"
          delay={0.35}
          className="hero-route"
        />
      )}

      <LayoutGroup>
        <h1 ref={headline} className="hero-h1">
          <span className="block whitespace-nowrap">
            <button
              type="button"
              className="hero-w1"
              aria-label={`${scene.first[person]}: сменить, для кого`}
              onClick={() => {
                stop();
                setPickedPerson((person + 1) % sampleNames.length);
              }}
            >
              <RollingText text={scene.first[person]} className="accent" />
            </button>{" "}
            <motion.span
              layout="position"
              className="inline-block"
              transition={{ duration: 0.52, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <RollingText text={`${scene.second[person]}.`} />
            </motion.span>
          </span>
          <span className="block whitespace-nowrap">
            <RollingText text={`${scene.place}.`} />
          </span>
        </h1>
      </LayoutGroup>

      <p className="hero-lead lead">
        Подарки с именем, 3D-печать в Астане.{" "}
        <span className="whitespace-nowrap">От {lowestPrice()}.</span> Впишите имя и увидите вещь до печати.
      </p>

      <div
        ref={chips}
        className="hero-chips chips chips-scroll md:flex-wrap"
        role="group"
        aria-label="Где будет стоять"
        onPointerDown={stop}
      >
        {scenes.map(({ key, place }, index) => (
          <button
            key={key}
            type="button"
            className="chip"
            aria-pressed={index === sceneIndex}
            onClick={() => show(index)}
          >
            {place}
          </button>
        ))}
      </div>

      <div className="hero-ctl">
        <div className="field field-lg max-w-[420px]">
          <label htmlFor="hero-name">Чьё имя?</label>
          <input
            id="hero-name"
            value={name}
            placeholder={sampleNames[person]}
            maxLength={NAME_MAX}
            autoComplete="off"
            autoCapitalize="words"
            enterKeyHint="done"
            onFocus={stop}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 md:grid md:justify-items-start md:gap-4">
          <PriceLine product={product} className="text-[0.9375rem] md:text-[1rem]" />
          <button
            type="button"
            className="link py-2 text-[0.9375rem] md:hidden"
            aria-haspopup="dialog"
            onClick={orderShown}
          >
            Заказать
          </button>
        </div>
        <div className="hidden flex-wrap items-center gap-x-6 gap-y-3 md:flex">
          <button type="button" className="btn" aria-haspopup="dialog" onClick={orderShown}>
            Заказать с превью
          </button>
          <Link href="/podbor" className="link text-[0.9375rem]">
            Не знаете, что подарить? Подберём
          </Link>
        </div>
      </div>
    </section>
  );
}
