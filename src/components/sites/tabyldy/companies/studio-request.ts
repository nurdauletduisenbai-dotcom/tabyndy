"use client";

import { useSyncExternalStore } from "react";

/** What the visitor set up in the studio, on its way to the form below. */
export interface StudioRequest {
  idea: string;
  quantity?: number;
  company: string;
  note: string;
}

let request: StudioRequest | null = null;
const listeners = new Set<() => void>();

export function sendToForm(next: StudioRequest) {
  request = { ...next };
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => void listeners.delete(notify);
}

export const useStudioRequest = () =>
  useSyncExternalStore(
    subscribe,
    () => request,
    () => null,
  );
