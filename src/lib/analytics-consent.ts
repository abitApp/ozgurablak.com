"use client";

import { useSyncExternalStore } from "react";
import {
  isInternalTraffic,
  subscribeInternalTraffic,
} from "@/lib/internal-traffic";

export type AnalyticsConsent = "granted" | "denied" | null;

const STORAGE_KEY = "analytics_consent_v1";
const listeners = new Set<() => void>();
let memoryConsent: AnalyticsConsent | undefined;

function readStoredConsent(): AnalyticsConsent {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

function notify(): void {
  for (const listener of listeners) listener();
}

export function getAnalyticsConsent(): AnalyticsConsent {
  if (memoryConsent !== undefined) return memoryConsent;
  return readStoredConsent();
}

export function setAnalyticsConsent(next: Exclude<AnalyticsConsent, null>): void {
  memoryConsent = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // The in-memory choice still applies for this page session.
  }
  notify();
}

export function subscribeAnalyticsConsent(listener: () => void): () => void {
  listeners.add(listener);

  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== STORAGE_KEY) return;
    memoryConsent = undefined;
    listener();
  };
  window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function analyticsMaySend(): boolean {
  return getAnalyticsConsent() === "granted" && !isInternalTraffic();
}

export function useAnalyticsPermission(): {
  consent: AnalyticsConsent;
  internal: boolean;
  allowed: boolean;
} {
  const consent = useSyncExternalStore(
    subscribeAnalyticsConsent,
    getAnalyticsConsent,
    () => null,
  );
  const internal = useSyncExternalStore(
    subscribeInternalTraffic,
    isInternalTraffic,
    () => false,
  );

  return {
    consent,
    internal,
    allowed: consent === "granted" && !internal,
  };
}
