"use client";

import { useMemo, useState } from "react";
import type { NewPinnedInsight, PinnedInsight } from "@/types/pinned-insight";

function normalizeInsightId(insight: NewPinnedInsight) {
  return `${insight.section}:${insight.title}:${insight.detail}:${insight.source ?? ""}`
    .toLowerCase()
    .replace(/[^a-z0-9:/._ -]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getStorageKey(repoUrl: string) {
  return `codebase-onboarding-ai:pins:${repoUrl}`;
}

function readStoredPins(storageKey: string) {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const storedValue = window.localStorage.getItem(storageKey);

    if (!storedValue) {
      return [];
    }

    const parsedValue = JSON.parse(storedValue) as PinnedInsight[];
    return Array.isArray(parsedValue) ? parsedValue : [];
  } catch {
    return [];
  }
}

export function usePinnedInsights(repoUrl: string) {
  const storageKey = useMemo(() => getStorageKey(repoUrl), [repoUrl]);
  const [, setVersion] = useState(0);
  const pins = readStoredPins(storageKey);

  return {
    pins,
    pinInsight: (insight: NewPinnedInsight) => {
      const currentPins = pins;
      const nextPin: PinnedInsight = {
        ...insight,
        id: normalizeInsightId(insight)
      };

      if (currentPins.some((existingPin) => existingPin.id === nextPin.id)) {
        return;
      }

      window.localStorage.setItem(storageKey, JSON.stringify([nextPin, ...currentPins]));
      setVersion((currentValue) => currentValue + 1);
    },
    removePin: (pinId: string) => {
      const nextPins = pins.filter((pin) => pin.id !== pinId);
      window.localStorage.setItem(storageKey, JSON.stringify(nextPins));
      setVersion((currentValue) => currentValue + 1);
    },
    clearPins: () => {
      window.localStorage.setItem(storageKey, JSON.stringify([]));
      setVersion((currentValue) => currentValue + 1);
    }
  };
}
