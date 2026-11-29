"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

const NOOP = () => {};

/**
 * Hydration-safe localStorage hook built on React 19's useSyncExternalStore.
 */
export function useLocalStorageState<T>(
  key: string,
  fallback: T,
  validate?: (value: unknown) => value is T
): [T, (next: T | ((prev: T) => T)) => void] {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (typeof window === "undefined") return NOOP;
      const customEvent = `airaware:storage:${key}`;
      const handleStorage = (e: StorageEvent) => {
        if (e.key === null || e.key === key) onStoreChange();
      };
      window.addEventListener("storage", handleStorage);
      window.addEventListener(customEvent, onStoreChange);
      return () => {
        window.removeEventListener("storage", handleStorage);
        window.removeEventListener(customEvent, onStoreChange);
      };
    },
    [key]
  );

  const getSnapshot = useCallback(() => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }, [key]);

  const raw = useSyncExternalStore(subscribe, getSnapshot, () => null);

  const value = useMemo<T>(() => {
    if (!raw) return fallback;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (validate) {
        return validate(parsed) ? parsed : fallback;
      }
      return parsed as T;
    } catch {
      return fallback;
    }
  }, [raw, fallback, validate]);

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const resolved =
        typeof next === "function"
          ? (next as (prev: T) => T)(value)
          : next;
      try {
        window.localStorage.setItem(key, JSON.stringify(resolved));
        window.dispatchEvent(new Event(`airaware:storage:${key}`));
      } catch {
        // Ignore quota or private-mode errors
      }
    },
    [key, value]
  );

  return [value, setValue];
}

export function useIsOffline(): boolean {
  const subscribe = useCallback((onStoreChange: () => void) => {
    if (typeof window === "undefined") return NOOP;
    window.addEventListener("online", onStoreChange);
    window.addEventListener("offline", onStoreChange);
    return () => {
      window.removeEventListener("online", onStoreChange);
      window.removeEventListener("offline", onStoreChange);
    };
  }, []);

  return useSyncExternalStore(
    subscribe,
    () => !navigator.onLine,
    () => false
  );
}
