"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Compass,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Wind,
  X,
} from "lucide-react";
import { PRESET_LOCATIONS } from "@/lib/presets";
import { SCALE_METADATA } from "@/lib/aqi";
import type { AqiScale, GeoLocation } from "@/lib/types";

interface HeaderLocationBarProps {
  location: GeoLocation;
  scale: AqiScale;
  isLoading: boolean;
  onSelectLocation: (loc: GeoLocation) => void;
  onScaleChange: (scale: AqiScale) => void;
  onRefresh: () => void;
}

export function HeaderLocationBar({
  location,
  scale,
  isLoading,
  onSelectLocation,
  onScaleChange,
  onRefresh,
}: HeaderLocationBarProps) {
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
            ? "Location permission denied. Pick or search a city."
            : "Could not read location. Search by city instead."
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
    <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-[#071426]/95 text-white backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
          {/* Brand + Mobile Refresh */}
          <div className="flex items-center justify-between gap-3">
            <a
              href="#top"
              className="flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500 text-slate-950">
                <Wind className="h-4 w-4 stroke-[2.25]" aria-hidden="true" />
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-bold tracking-tight text-white sm:text-base">
                  AirAware
                </span>
                <span className="hidden text-xs font-medium text-slate-400 sm:inline">
                  Breathe smarter. Live better.
                </span>
              </div>
            </a>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              aria-label="Refresh air quality forecast"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/90 bg-[#0B1E36] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-500/60 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-50 md:hidden"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-cyan-400 ${isLoading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          </div>

          {/* Right Controls: Location Selector Popover + Scale Toggle + Refresh */}
          <div className="flex flex-wrap items-center gap-2">
            <div ref={containerRef} className="relative flex-1 sm:w-72 md:w-80">
              <button
                type="button"
                aria-haspopup="dialog"
                aria-expanded={popoverOpen}
                onClick={() => {
                  setPopoverOpen((prev) => !prev);
                  setTimeout(() => inputRef.current?.focus(), 20);
                }}
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-700/90 bg-[#0B1E36] px-3 py-1.5 text-left text-xs transition hover:border-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <MapPin
                    className="h-3.5 w-3.5 shrink-0 text-cyan-400"
                    aria-hidden="true"
                  />
                  <span className="truncate font-semibold text-white">
                    {location.name}
                  </span>
                  {location.admin1 && (
                    <span className="hidden truncate text-slate-400 sm:inline">
                      {location.admin1}
                    </span>
                  )}
                </span>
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
                  aria-label="Choose location"
                  className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-xl border border-slate-700 bg-[#0B1E36] shadow-2xl sm:min-w-[340px]"
                >
                  <div className="border-b border-slate-800 p-2">
                    <div className="flex items-center rounded-lg border border-slate-700 bg-[#071426] px-2.5 focus-within:border-cyan-400">
                      <Search
                        className="h-3.5 w-3.5 shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                      <label htmlFor="city-search-input" className="sr-only">
                        Search city
                      </label>
                      <input
                        ref={inputRef}
                        id="city-search-input"
                        type="text"
                        role="combobox"
                        aria-expanded={popoverOpen}
                        aria-controls="city-search-listbox"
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
                        className="w-full bg-transparent px-2 py-1.5 text-xs text-white placeholder:text-slate-400 focus:outline-none"
                      />
                      {searching ? (
                        <Loader2
                          className="h-3.5 w-3.5 shrink-0 animate-spin text-cyan-400"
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
                            className="rounded p-0.5 text-slate-400 hover:text-white"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )
                      )}
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2 px-1">
                      <button
                        type="button"
                        onClick={handleGeolocate}
                        disabled={geolocating}
                        className="inline-flex items-center gap-1.5 rounded-md bg-slate-800/80 px-2.5 py-1 text-[11px] font-medium text-cyan-200 transition hover:bg-slate-800 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-60"
                      >
                        {geolocating ? (
                          <Loader2
                            className="h-3 w-3 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Compass className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>Use my current location</span>
                      </button>
                      <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
                        {query.trim().length >= 2 ? "Results" : "Quick Cities"}
                      </span>
                    </div>

                    {geoError && (
                      <p role="status" className="mt-1.5 px-1 text-[11px] text-amber-300">
                        {geoError}
                      </p>
                    )}
                  </div>

                  <div id="city-search-listbox" role="listbox" aria-label="Cities">
                    {searchError ? (
                      <p className="px-3 py-3 text-xs text-rose-300">
                        {searchError}
                      </p>
                    ) : query.trim().length >= 2 &&
                      results.length === 0 &&
                      !searching ? (
                      <p className="px-3 py-3 text-xs text-slate-300">
                        No matching cities found. Check spelling and try again.
                      </p>
                    ) : (
                      <ul className="max-h-60 divide-y divide-slate-800/80 overflow-y-auto">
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
                                    ? "bg-cyan-500/20 text-white"
                                    : "text-slate-200 hover:bg-slate-800/80"
                                }`}
                              >
                                <span className="flex min-w-0 items-center gap-2">
                                  {isCurrent ? (
                                    <Check
                                      className="h-3.5 w-3.5 shrink-0 text-cyan-400"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <MapPin
                                      className="h-3.5 w-3.5 shrink-0 text-slate-400"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span className="truncate font-medium">
                                    {item.name}
                                  </span>
                                  <span className="truncate text-[11px] text-slate-400">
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

            {/* Scale Switcher */}
            <div
              role="group"
              aria-label="Select AQI scale"
              className="inline-flex rounded-lg border border-slate-700/90 bg-[#0B1E36] p-0.5"
            >
              {(["us_aqi", "european_aqi"] as const).map((option) => {
                const active = scale === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    title={SCALE_METADATA[option].description}
                    onClick={() => onScaleChange(option)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                      active
                        ? "bg-cyan-500 text-slate-950"
                        : "text-slate-300 hover:text-white"
                    }`}
                  >
                    {option === "us_aqi" ? "US AQI" : "EU AQI"}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              aria-label="Refresh air quality forecast"
              className="hidden items-center gap-1.5 rounded-lg border border-slate-700/90 bg-[#0B1E36] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-cyan-500/60 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-50 md:inline-flex"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-cyan-400 ${isLoading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
