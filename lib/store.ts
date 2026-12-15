"use client";
import { useCallback, useEffect, useState } from "react";
import type { HealthProfile, HistoryRecord, Lang } from "./types";

export interface Settings {
  lang: Lang;
  onboarded: boolean;
  bigText: boolean;
  rural: boolean;
  village: string;
}

export const DEFAULT_SETTINGS: Settings = {
  lang: "ru",
  onboarded: false,
  bigText: false,
  rural: false,
  village: "kyzylzhuldyz",
};
export const EMPTY_PROFILE: HealthProfile = { allergies: [], chronic: [], meds: [] };

const KEYS = { settings: "medai.settings.v1", history: "medai.history.v1", profile: "medai.profile.v1" } as const;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const v = JSON.parse(raw);
    return typeof fallback === "object" && !Array.isArray(fallback) ? { ...fallback, ...v } : v;
  } catch {
    return fallback;
  }
}

/** Состояние в localStorage. До гидратации возвращает значение по умолчанию. */
function usePersisted<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(fallback);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setValue(read(key, fallback));
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const v = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        try {
          localStorage.setItem(key, JSON.stringify(v));
        } catch {
          /* приватный режим или переполнение — работаем в памяти */
        }
        return v;
      });
    },
    [key],
  );
  return [value, update, ready] as const;
}

export const useSettings = () => usePersisted<Settings>(KEYS.settings, DEFAULT_SETTINGS);
export const useHistory = () => usePersisted<HistoryRecord[]>(KEYS.history, []);
export const useProfile = () => usePersisted<HealthProfile>(KEYS.profile, EMPTY_PROFILE);

export function clearAll() {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
