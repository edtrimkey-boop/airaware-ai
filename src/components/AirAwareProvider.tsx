"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { DEFAULT_LOCATION } from "@/lib/presets";
import { useIsOffline, useLocalStorageState } from "@/lib/use-local-storage";
import type { AirQualitySummary, AqiScale, GeoLocation } from "@/lib/types";

const LOCATION_STORAGE_KEY = "airaware_location_v1";
const SCALE_STORAGE_KEY = "airaware_scale_v1";

function isValidGeoLocation(val: unknown): val is GeoLocation {
  if (!val || typeof val !== "object") return false;
  const obj = val as Record<string, unknown>;
  return (
    typeof obj.name === "string" &&
    typeof obj.latitude === "number" &&
    Number.isFinite(obj.latitude) &&
    typeof obj.longitude === "number" &&
    Number.isFinite(obj.longitude) &&
    (obj.source === "search" ||
      obj.source === "geolocation" ||
      obj.source === "preset")
  );
}

function isValidScale(val: unknown): val is AqiScale {
  return val === "us_aqi" || val === "european_aqi";
}

interface AirAwareContextValue {
  location: GeoLocation;
  scale: AqiScale;
  summary: AirQualitySummary | null;
  isLoading: boolean;
  error: string | null;
  isOffline: boolean;
  assistantOpen: boolean;
  setAssistantOpen: (open: boolean) => void;
  selectLocation: (loc: GeoLocation) => void;
  setScale: (scale: AqiScale) => void;
  refresh: () => void;
}

const AirAwareContext = createContext<AirAwareContextValue | null>(null);

export function AirAwareProvider({ children }: { children: ReactNode }) {
  const [location, setStoredLocation] = useLocalStorageState<GeoLocation>(
    LOCATION_STORAGE_KEY,
    DEFAULT_LOCATION,
    isValidGeoLocation
  );
  const [scale, setStoredScale] = useLocalStorageState<AqiScale>(
    SCALE_STORAGE_KEY,
    "us_aqi",
    isValidScale
  );
  const isOffline = useIsOffline();

  const [summary, setSummary] = useState<AirQualitySummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [assistantOpen, setAssistantOpen] = useState(false);

  const selectLocation = useCallback(
    (loc: GeoLocation) => {
      setIsLoading(true);
      setError(null);
      setStoredLocation(loc);
    },
    [setStoredLocation]
  );

  const setScale = useCallback(
    (nextScale: AqiScale) => {
      setStoredScale(nextScale);
    },
    [setStoredScale]
  );

  const refresh = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setRefreshNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchForecast() {
      try {
        const params = new URLSearchParams({
          lat: location.latitude.toString(),
          lon: location.longitude.toString(),
          name: location.name,
          source: location.source,
        });
        if (location.country) params.set("country", location.country);
        if (location.admin1) params.set("admin1", location.admin1);

        const res = await fetch(`/api/air-quality?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as AirQualitySummary & {
          error?: string;
        };
        if (!res.ok) {
          setError(data.error ?? "Failed to fetch air quality forecast.");
        } else {
          setSummary(data);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError(
            navigator.onLine
              ? "Network error while loading Open-Meteo air quality data."
              : "You appear to be offline. Reconnect to refresh live data."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void fetchForecast();
    return () => controller.abort();
  }, [location, refreshNonce]);

  return (
    <AirAwareContext.Provider
      value={{
        location,
        scale,
        summary,
        isLoading,
        error,
        isOffline,
        assistantOpen,
        setAssistantOpen,
        selectLocation,
        setScale,
        refresh,
      }}
    >
      {children}
    </AirAwareContext.Provider>
  );
}

export function useAirAware(): AirAwareContextValue {
  const ctx = useContext(AirAwareContext);
  if (!ctx) {
    throw new Error("useAirAware must be used within AirAwareProvider.");
  }
  return ctx;
}
