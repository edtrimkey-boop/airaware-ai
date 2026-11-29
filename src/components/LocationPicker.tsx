"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Compass,
  Loader2,
  MapPin,
  Search,
  X,
} from "lucide-react";
import { PRESET_LOCATIONS } from "@/lib/presets";
import type { GeoLocation } from "@/lib/types";

interface LocationPickerProps {
  location: GeoLocation;
  onSelectLocation: (loc: GeoLocation) => void;
}

export function LocationPicker({
  location,
  onSelectLocation,
}: LocationPickerProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeoLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [geolocating, setGeolocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setPopoverOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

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
          setActiveIndex(-1);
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

  const handleChoose = (loc: GeoLocation) => {
    onSelectLocation(loc);
    setQuery("");
    setResults([]);
    setSearchError(null);
    setPopoverOpen(false);
    setGeoError(null);
  };

  const handleGeolocate = () => {
    setGeoError(null);
    if (!("geolocation" in navigator)) {
      setGeoError("Browser geolocation is not supported here.");
      return;
    }
    setGeolocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeolocating(false);
        handleChoose({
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

  const displayedList =
    query.trim().length >= 2 ? results : [...PRESET_LOCATIONS];

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!popoverOpen || displayedList.length === 0) {
      if (e.key === "Escape") setPopoverOpen(false);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % displayedList.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        prev <= 0 ? displayedList.length - 1 : prev - 1
      );
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      handleChoose(displayedList[activeIndex]);
    } else if (e.key === "Escape") {
      setPopoverOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={popoverOpen}
        onClick={() => {
          setPopoverOpen((prev) => !prev);
          setTimeout(() => inputRef.current?.focus(), 20);
        }}
        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-left text-xs shadow-2xs transition hover:border-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
      >
        <MapPin
          className="h-3.5 w-3.5 shrink-0 text-cyan-700"
          aria-hidden="true"
        />
        <span className="max-w-[140px] truncate font-semibold text-slate-900 sm:max-w-[200px]">
          {location.name}
        </span>
        {location.admin1 && (
          <span className="hidden truncate text-slate-400 md:inline">
            {location.admin1}
          </span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${
            popoverOpen ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {popoverOpen && (
        <div
          role="dialog"
          aria-label="Select location"
          className="absolute right-0 z-50 mt-2 w-[min(92vw,340px)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
        >
          <div className="border-b border-slate-100 p-2.5">
            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 focus-within:border-cyan-500 focus-within:bg-white">
              <Search
                className="h-3.5 w-3.5 shrink-0 text-slate-400"
                aria-hidden="true"
              />
              <label htmlFor="app-city-search" className="sr-only">
                Search city
              </label>
              <input
                ref={inputRef}
                id="app-city-search"
                type="text"
                role="combobox"
                aria-expanded={popoverOpen}
                aria-controls="app-city-listbox"
                aria-autocomplete="list"
                value={query}
                onChange={(e) => {
                  const next = e.target.value;
                  setQuery(next);
                  if (next.trim().length < 2) {
                    setResults([]);
                    setSearchError(null);
                    setSearching(false);
                  }
                }}
                onKeyDown={handleInputKeyDown}
                placeholder="Search any city worldwide..."
                className="w-full bg-transparent px-2 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {searching ? (
                <Loader2
                  className="h-3.5 w-3.5 shrink-0 animate-spin text-cyan-600"
                  aria-hidden="true"
                />
              ) : (
                query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setQuery("");
                      setResults([]);
                      setSearchError(null);
                      inputRef.current?.focus();
                    }}
                    className="rounded p-0.5 text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )
              )}
            </div>

            <div className="mt-2 flex items-center justify-between gap-2 px-0.5">
              <button
                type="button"
                onClick={handleGeolocate}
                disabled={geolocating}
                className="inline-flex items-center gap-1.5 rounded-md bg-cyan-50 px-2.5 py-1 text-[11px] font-semibold text-cyan-800 transition hover:bg-cyan-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:opacity-60"
              >
                {geolocating ? (
                  <Loader2
                    className="h-3 w-3 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Compass className="h-3 w-3" aria-hidden="true" />
                )}
                <span>Use my location</span>
              </button>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {query.trim().length >= 2 ? "Matches" : "Quick Cities"}
              </span>
            </div>

            {geoError && (
              <p role="status" className="mt-1.5 px-0.5 text-[11px] text-amber-700">
                {geoError}
              </p>
            )}
          </div>

          <div id="app-city-listbox" role="listbox" aria-label="Cities">
            {searchError ? (
              <p className="px-3 py-3 text-xs text-rose-700">{searchError}</p>
            ) : query.trim().length >= 2 &&
              results.length === 0 &&
              !searching ? (
              <p className="px-3 py-3 text-xs text-slate-500">
                No matching cities found. Check spelling and try again.
              </p>
            ) : (
              <ul className="max-h-60 divide-y divide-slate-100 overflow-y-auto">
                {displayedList.map((item, idx) => {
                  const isCurrent =
                    item.name === location.name &&
                    Math.abs(item.latitude - location.latitude) < 0.05;
                  return (
                    <li
                      key={`${item.name}-${item.latitude}-${item.longitude}`}
                    >
                      <button
                        type="button"
                        role="option"
                        aria-selected={idx === activeIndex || isCurrent}
                        onClick={() => handleChoose(item)}
                        className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition ${
                          idx === activeIndex
                            ? "bg-cyan-50 text-slate-950"
                            : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          {isCurrent ? (
                            <Check
                              className="h-3.5 w-3.5 shrink-0 text-cyan-600"
                              aria-hidden="true"
                            />
                          ) : (
                            <MapPin
                              className="h-3.5 w-3.5 shrink-0 text-slate-400"
                              aria-hidden="true"
                            />
                          )}
                          <span className="truncate font-medium text-slate-900">
                            {item.name}
                          </span>
                          <span className="truncate text-[11px] text-slate-500">
                            {[item.admin1, item.country]
                              .filter(Boolean)
                              .join(", ")}
                          </span>
                        </span>
                        <span className="ml-2 shrink-0 font-mono text-[10px] text-slate-400 tabular-nums">
                          {item.latitude.toFixed(2)},{" "}
                          {item.longitude.toFixed(2)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
