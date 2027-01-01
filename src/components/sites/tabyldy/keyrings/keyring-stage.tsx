"use client";

import { useReducedMotion } from "motion/react";
import Image from "next/image";
import { type Ref, useEffect, useImperativeHandle, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { type Keyring, type KeyringId, posterOf } from "./keyrings";
import type { KeyringScene } from "./scene/keyring-scene";
import type { KeyringState } from "./scene/model";

/** How far from the screen the model starts loading. */
const LOAD_MARGIN = "240px";

export interface KeyringStageHandle {
  snapshot: (label: string) => Promise<Blob | null>;
}

interface KeyringStageProps {
  keyring: Keyring;
  state: KeyringState;
  className?: string;
  ref?: Ref<KeyringStageHandle>;
}

/** The live 3D model over a still picture, which stays if the model cannot be shown. */
export function KeyringStage({ keyring, state, className, ref }: KeyringStageProps) {
  const still = useReducedMotion();
  const container = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<KeyringScene | null>(null);
  const [shownId, setShownId] = useState<KeyringId | null>(null);
  const [isUsed, setIsUsed] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [spoken, setSpoken] = useState("");
  const latestState = useRef(state);
  useEffect(() => {
    latestState.current = state;
  }, [state]);

  useImperativeHandle(
    ref,
    () => ({
      snapshot: async (label) => (scene && shownId === keyring.id ? scene.snapshot(label) : null),
    }),
    [scene, shownId, keyring.id],
  );

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let created: KeyringScene | null = null;
    let isGone = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        observer.disconnect();
        import("./scene/keyring-scene")
          .then(({ createKeyringScene }) => {
            if (isGone) return;
            created = createKeyringScene(element, {
              still: !!still,
              onUse: () => setIsUsed(true),
              onSay: setSpoken,
            });
            setScene(created);
          })
          .catch(() => setHasFailed(true));
      },
      { rootMargin: LOAD_MARGIN },
    );
    observer.observe(element);
    return () => {
      isGone = true;
      observer.disconnect();
      created?.dispose();
      setScene(null);
      setShownId(null);
    };
  }, [still]);

  useEffect(() => {
    if (!scene) return;
    let isStale = false;
    scene.show(keyring.id, latestState.current).then(
      () => {
        if (isStale) return;
        setShownId(keyring.id);
        setHasFailed(false);
        setSpoken("");
      },
      () => {
        if (!isStale) setHasFailed(true);
      },
    );
    return () => {
      isStale = true;
    };
  }, [scene, keyring.id]);

  useEffect(() => {
    if (shownId === keyring.id) scene?.update(state);
  }, [scene, shownId, keyring.id, state]);

  useEffect(() => scene?.mute(isMuted), [scene, isMuted]);

  const isLive = !hasFailed && !!shownId;
  return (
    <div
      ref={container}
      className={cn("br-stage", className)}
      data-live={isLive || undefined}
      role="group"
      aria-label={`${keyring.tab}: живая 3D-модель`}
    >
      <Image
        src={posterOf(keyring.id)}
        alt={`3D-модель: ${keyring.tab}. ${keyring.line}`}
        fill
        sizes="(min-width: 768px) 720px, 100vw"
        priority
        draggable={false}
        className="br-poster"
      />
      <p className="br-hint m-0" data-off={(isUsed && !spoken) || hasFailed || undefined} aria-live="polite">
        {spoken || keyring.hint}
      </p>
      {isLive && (
        <div className="br-tools">
          <button
            type="button"
            className="br-tool"
            data-icon
            aria-pressed={isMuted}
            aria-label={isMuted ? "Включить звук" : "Выключить звук"}
            onClick={() => setIsMuted(!isMuted)}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 22 22"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M3.5 8.5v5h3.2l4.3 3.6V4.9L6.7 8.5z" />
              <path
                d={
                  isMuted
                    ? "m14.5 8.7 4.6 4.6m0-4.6-4.6 4.6"
                    : "M14.3 8.2a4 4 0 0 1 0 5.6M16.8 5.8a7.4 7.4 0 0 1 0 10.4"
                }
              />
            </svg>
          </button>
          <button
            type="button"
            className="br-tool"
            onClick={() => {
              scene?.act();
              setIsUsed(true);
            }}
          >
            {keyring.action}
          </button>
        </div>
      )}
    </div>
  );
}
