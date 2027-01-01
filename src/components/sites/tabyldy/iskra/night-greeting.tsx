"use client";

import { useReducedMotion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import {
  type CSSProperties,
  type KeyboardEvent,
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { peaks } from "../data/peaks";
import { type Pick, pickName, setupSearch } from "../gora/pick";
import { whatsappWith } from "../lib/links";
import { useAnswer } from "../lib/stored-answers";
import { withFullStop } from "../lib/typography";
import { useMediaQuery } from "../lib/use-media-query";
import { HOLD_MS, HoldToWake } from "./hold-to-wake";
import { LoadingScreen } from "./loading-screen";
import { MountainPanel } from "./mountain-panel";
import { MountainSearch } from "./mountain-search";
import { shotFor, type Step } from "./shots";
import { createSound, type Effect } from "./sound";
import { SoundHint } from "./sound-hint";
import { Story } from "./story";
import { useNightScene } from "./use-night-scene";
import { Words } from "./words";

/** Opens the sentence when the name is not known. */
const NO_NAME = "Привет";
const PHOTOS = "/sites/tabyldy/iskra";
const KEY_STEP = 0.35;
/** The button appears after this even if the mountain is still loading. */
const PATIENCE_MS = 6000;
/** Share of the mountain above the clouds before it wakes up. */
const ASLEEP = 0.5;
/** The strong beat of the music, in seconds. */
const MUSIC_START = 7.56;

const storyOf = (mountain: string) => [
  { big: withFullStop(mountain), small: "Теперь это твоя гора", seconds: 4.5 },
  { big: "Точь-в-точь как настоящая.", small: "Каждый склон и каждое ущелье на своём месте", seconds: 5 },
];

/** How long the camera flies to the new place, in milliseconds. */
function flightTime(from: Step, to: Step, slide: number, isHeld: boolean) {
  if (to === "hold") {
    if (isHeld) return HOLD_MS;
    return from === "hold" ? 600 : 1300;
  }
  if (to === "story") return slide ? 2200 : 900;
  return from === to ? 800 : 1500;
}

/** Name of the recipient, a mountain to choose, and the moment it wakes up under a finger. */
export function NightGreeting() {
  const still = !!useReducedMotion();
  const isWide = useMediaQuery("(min-width: 900px)");
  const [storedName] = useAnswer("name");
  const name = storedName.trim() || NO_NAME;

  const [step, setStep] = useState<Step>("hello");
  const [slide, setSlide] = useState(0);
  const [pick, setPick] = useState<Pick>({ kind: "place", place: peaks[0] });
  const [isHeld, setIsHeld] = useState(false);
  const [flashes, setFlashes] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isLate, setIsLate] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [panel, setPanel] = useState({ width: 0, height: 0 });
  const [sound] = useState(createSound);

  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const shot = () =>
    shotFor(step, slide, { isWide, panel, stageHeight: stage.current?.clientHeight ?? 800 });
  const { scene, hasFailed, isLive, isLost, problem, isBuilding } = useNightScene(stage, pick, {
    still,
    firstShot: shot,
  });
  const mountain = pickName(pick);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsLate(true), PATIENCE_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (isLive) sound.prepare();
  }, [sound, isLive]);
  useEffect(() => sound.mute(isMuted), [sound, isMuted]);
  useEffect(() => {
    const onVisibility = () => sound.sleep(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      sound.dispose();
    };
  }, [sound]);

  // The on-screen keyboard covers the panel unless the page shrinks to what is left.
  useEffect(() => {
    const viewport = window.visualViewport;
    const element = root.current;
    if (!viewport || !element) return;
    const onResize = () => {
      const hasKeyboard = window.innerHeight - viewport.height > 120;
      element.style.height = hasKeyboard ? `${viewport.height}px` : "";
      if (hasKeyboard) window.scrollTo(0, 0);
    };
    viewport.addEventListener("resize", onResize);
    return () => viewport.removeEventListener("resize", onResize);
  }, []);

  const measurePanel = useCallback((element: HTMLDivElement) => {
    const observer = new ResizeObserver(() =>
      setPanel({ width: element.offsetWidth, height: element.offsetHeight }),
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      setPanel({ width: 0, height: 0 });
    };
  }, []);

  const lastFlight = useRef<Step>("hello");
  const fly = useEffectEvent(() => {
    scene?.look(shot(), flightTime(lastFlight.current, step, slide, isHeld));
    lastFlight.current = step;
  });
  useEffect(() => fly(), [scene, step, slide, isHeld, isWide, panel]);

  const lastRise = useRef<Step>("hello");
  useEffect(() => {
    if (!scene || step === "story") return;
    const wasHello = lastRise.current === "hello";
    lastRise.current = step;
    if (step === "hello") scene.rise(0, 0);
    else if (step === "hold") scene.rise(ASLEEP, 900);
    else scene.rise(ASLEEP, wasHello ? 1900 : 600);
  }, [scene, step]);

  const rumble = useRef<((fadeSeconds?: number) => void) | null>(null);
  const play = (effect: Effect, volume?: number) => sound.effect(effect, volume);

  const awake = (wasHeld: boolean) => {
    sound.wake();
    rumble.current?.(0.4);
    if (wasHeld) {
      setFlashes((count) => count + 1);
      scene?.shake(1);
      scene?.celebrate();
      play("blast");
      navigator.vibrate?.([80, 40, 260]);
    } else {
      scene?.rise(1, 600);
    }
    sound.playMusic(MUSIC_START, 0.12);
    setIsHeld(false);
    setSlide(0);
    setStep("story");
  };

  const onSlide = (index: number) => {
    setSlide(index);
    if (index) play("word");
  };

  const choose = (next: Pick) => {
    play("tap");
    setPick(next);
    setStep("choose");
  };

  const onStageKey = (event: KeyboardEvent) => {
    if (event.target !== event.currentTarget) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    scene?.turn(event.key === "ArrowLeft" ? -KEY_STEP : KEY_STEP);
  };

  const giftSearch = setupSearch({
    pick,
    height: "tall",
    isMiddle: false,
    stone: "grey",
    route: true,
    line1: null,
    line2: null,
  });

  const certificateMessage = `Здравствуйте! У меня сертификат на гору. Выбираю: ${mountain}.${
    pick.kind === "track" ? " Файл маршрута пришлю в чат." : ""
  }`;

  return (
    <div
      ref={root}
      className="dar"
      data-step={step}
      data-live={isLive || undefined}
      data-failed={hasFailed || undefined}
    >
      <div
        ref={stage}
        className="dar-stage"
        role="group"
        aria-label="Гора в комнате, 3D. В новогодний вечер. Стрелки влево и вправо поворачивают."
        tabIndex={isLive && step !== "hello" ? 0 : undefined}
        onKeyDown={onStageKey}
      >
        {hasFailed && (
          <div className="dar-photo">
            {["room", "room-mountain", ...(step === "hello" ? ["room-dark"] : [])].map((photo) => (
              <Image key={photo} src={`${PHOTOS}/${photo}.webp`} alt="" fill sizes="100vw" draggable={false} />
            ))}
          </div>
        )}
      </div>
      {flashes > 0 && !still && <div key={flashes} className="dar-flash" aria-hidden />}
      {isLoading && (
        <LoadingScreen name={name} isReady={isLive || hasFailed} onEnd={() => setIsLoading(false)} />
      )}

      {step === "hello" && !isLoading && (
        <div className="dar-hello">
          <p className="dar-brand">Magic Puzzle</p>
          <h1 className="dar-title">
            <strong style={{ "--n": Math.max(name.length + 1, 4) } as CSSProperties}>{name},</strong>
            <em>под Новый год тебе подарили гору.</em>
            <span className="dar-lead">Любую. Какую, решать тебе.</span>
          </h1>
          {(isLive || isLate || hasFailed) && (
            <div className="dar-start">
              <SoundHint />
              <button
                type="button"
                className="btn dar-open"
                onClick={() => {
                  sound.wake();
                  setStep("choose");
                }}
              >
                Выбрать гору
              </button>
            </div>
          )}
        </div>
      )}

      {step === "hold" && (
        <HoldToWake
          mountain={mountain}
          isInstant={still}
          onPress={() => {
            sound.wake();
            rumble.current = play("rumble");
            setIsHeld(true);
            scene?.rise(1, HOLD_MS);
          }}
          onTremble={() => {
            scene?.shake(0.2);
            navigator.vibrate?.(15);
          }}
          onLetGo={() => {
            rumble.current?.(0.3);
            setIsHeld(false);
            scene?.rise(ASLEEP, 500);
          }}
          onAwake={awake}
        />
      )}

      {step === "story" && (
        <>
          <Story
            slides={storyOf(mountain)}
            still={still}
            onSlide={onSlide}
            onEnd={() => {
              sound.stopMusic(2.5);
              setStep("offer");
            }}
          />
          <div className="dar-top">
            <button type="button" onClick={() => setIsMuted((was) => !was)}>
              {isMuted ? "Включить звук" : "Без звука"}
            </button>
          </div>
        </>
      )}

      {step === "offer" && (
        <div className="dar-story">
          <div className="dar-hit" aria-live="polite">
            <Words text={"Вот она, твоя гора.\nОсталось её напечатать."} wait={300} />
          </div>
          <div className="dar-offer">
            <Link href={`/podarki/kamennaya-vershina?${giftSearch ?? ""}`} className="btn dar-open">
              Подарить гору
            </Link>
            <a className="dar-link" href={whatsappWith(certificateMessage)} target="_blank" rel="noreferrer">
              У меня сертификат, беру эту гору
            </a>
            <button type="button" className="dar-link" onClick={() => setStep("choose")}>
              Разбудить другую гору
            </button>
          </div>
        </div>
      )}

      {(step === "choose" || step === "find") && (
        <div ref={measurePanel} className="dar-panel">
          {step === "choose" ? (
            <MountainPanel
              pick={pick}
              isBuilding={isBuilding}
              problem={problem}
              canContinue={!isBuilding && !isLost}
              isHidden={!hasFailed}
              onPick={choose}
              onSearch={() => setStep("find")}
              onContinue={() => setStep(isLive && !hasFailed ? "hold" : "offer")}
            />
          ) : (
            <MountainSearch onPick={choose} onBack={() => setStep("choose")} />
          )}
        </div>
      )}
    </div>
  );
}
