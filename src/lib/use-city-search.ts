"use client";

import { useEffect, useState } from "react";
import type { GeoLocation } from "./types";

/**
 * Manages debounced city geocoding via `/api/geocode` and browser geolocation.
 */
export function useCitySearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeoLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [geolocating, setGeolocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const res = await fetch(
          `/api/geocode?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        const data = (await res.json()) as {
          results?: GeoLocation[];
          error?: string;
        };
        if (!res.ok) {
          setSearchError(data.error ?? "Location lookup failed.");
          setResults([]);
        } else {
          setResults(data.results ?? []);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setSearchError("Unable to search cities right now.");
          setResults([]);
        }
      } finally {
        setSearching(false);
      }
    }, 260);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const updateQuery = (next: string) => {
    setQuery(next);
    if (next.trim().length < 2) {
      setResults([]);
      setSearchError(null);
      setSearching(false);
    }
  };

  const clearSearch = () => {
    setQuery("");
    setResults([]);
    setSearchError(null);
    setGeoError(null);
  };

  const requestCurrentLocation = (onFound: (loc: GeoLocation) => void) => {
    setGeoError(null);
    if (!("geolocation" in navigator)) {
      setGeoError("Browser geolocation is not supported here.");
      return;
    }
    setGeolocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeolocating(false);
        onFound({
          name: "Current Location",
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
          source: "geolocation",
        });
      },
      (err) => {
        setGeolocating(false);
        setGeoError(
          err.code === err.PERMISSION_DENIED
            ? "Permission denied. Search by city instead."
            : "Could not read location. Search by city."
        );
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  };

  return {
    query,
    results,
    searching,
    searchError,
    geolocating,
    geoError,
    updateQuery,
    clearSearch,
    requestCurrentLocation,
  };
}
