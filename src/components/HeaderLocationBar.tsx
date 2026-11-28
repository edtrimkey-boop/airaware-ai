"use client";

import { useEffect, useRef, useState } from "react";
import {
  Compass,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Wind,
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
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [geolocating, setGeolocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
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
          setDropdownOpen(true);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setSearchError("Unable to search cities right now.");
          setResults([]);
        }
      } finally {
        setSearching(false);
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handleChoose = (loc: GeoLocation) => {
    onSelectLocation(loc);
    setQuery("");
    setResults([]);
    setDropdownOpen(false);
    setGeoError(null);
  };

  const handleGeolocate = () => {
    setGeoError(null);
    if (!("geolocation" in navigator)) {
      setGeoError("Browser geolocation is not supported in this browser.");
      return;
    }
    setGeolocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeolocating(false);
        handleChoose({
          name: "Your Current Location",
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
          source: "geolocation",
        });
      },
      (err) => {
        setGeolocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError("Location permission denied. Search for a city instead.");
        } else {
          setGeoError("Unable to determine your location. Please search by city.");
        }
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!dropdownOpen || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      handleChoose(results[activeIndex]);
    } else if (e.key === "Escape") {
      setDropdownOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#071426]/95 text-white backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Brand */}
          <div className="flex items-center justify-between gap-4">
            <a
              href="#top"
              className="flex items-center gap-3 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-teal-500 text-slate-950 shadow-sm shadow-cyan-500/30">
                <Wind className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <span className="block text-base font-bold tracking-tight text-white">
                  AirAware <span className="text-cyan-400">AI</span>
                </span>
                <span className="block text-xs text-slate-300">
                  Breathe smarter. Live better.
                </span>
              </div>
            </a>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              aria-label="Refresh air quality forecast"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-500/60 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-50 lg:hidden"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>

          {/* Search & Controls */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between lg:gap-3">
            <div ref={containerRef} className="relative flex-1 sm:min-w-[290px]">
              <label htmlFor="city-search-input" className="sr-only">
                Search city or region for air quality
              </label>
              <div className="flex items-center rounded-xl border border-slate-700/90 bg-[#0B1E36] px-3 focus-within:border-cyan-400 focus-within:ring-2 focus-within:ring-cyan-400/25">
                <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                <input
                  id="city-search-input"
                  type="text"
                  role="combobox"
                  aria-expanded={dropdownOpen}
                  aria-controls="city-search-listbox"
                  aria-autocomplete="list"
                  value={query}
                  onChange={(e) => {
                    const nextValue = e.target.value;
                    setQuery(nextValue);
                    if (nextValue.trim().length >= 2) {
                      setDropdownOpen(true);
                    } else {
                      setResults([]);
                      setSearchError(null);
                      setSearching(false);
                      setDropdownOpen(false);
                    }
                  }}
                  onFocus={() => {
                    if (results.length > 0 || searchError) setDropdownOpen(true);
                  }}
                  onKeyDown={handleInputKeyDown}
                  placeholder="Search city (e.g., Lahore, Milan, Delhi)..."
                  className="w-full bg-transparent px-2.5 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none"
                />
                {searching && (
                  <Loader2
                    className="h-4 w-4 shrink-0 animate-spin text-cyan-400"
                    aria-hidden="true"
                  />
                )}
              </div>

              {dropdownOpen && (query.trim().length >= 2 || searchError) && (
                <div
                  id="city-search-listbox"
                  role="listbox"
                  aria-label="Matching cities"
                  className="absolute left-0 right-0 z-50 mt-1.5 overflow-hidden rounded-xl border border-slate-700 bg-[#0B1E36] shadow-2xl"
                >
                  {searchError ? (
                    <p className="px-3.5 py-2.5 text-xs text-rose-300">
                      {searchError}
                    </p>
                  ) : results.length === 0 && !searching ? (
                    <p className="px-3.5 py-2.5 text-xs text-slate-300">
                      No matching cities found. Try another spelling.
                    </p>
                  ) : (
                    <ul className="max-h-64 divide-y divide-slate-800 overflow-y-auto">
                      {results.map((item, idx) => (
                        <li key={`${item.name}-${item.latitude}-${item.longitude}`}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={idx === activeIndex}
                            onClick={() => handleChoose(item)}
                            className={`flex w-full items-center justify-between px-3.5 py-2.5 text-left text-sm transition ${
                              idx === activeIndex
                                ? "bg-cyan-500/20 text-white"
                                : "text-slate-200 hover:bg-slate-800/80"
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <MapPin
                                className="h-3.5 w-3.5 shrink-0 text-cyan-400"
                                aria-hidden="true"
                              />
                              <span className="font-medium">{item.name}</span>
                              <span className="text-xs text-slate-400">
                                {[item.admin1, item.country].filter(Boolean).join(", ")}
                              </span>
                            </span>
                            <span className="font-mono text-[11px] text-slate-400">
                              {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleGeolocate}
                disabled={geolocating}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0B1E36] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/60 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-60"
              >
                {geolocating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" aria-hidden="true" />
                ) : (
                  <Compass className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                )}
                <span>Use my location</span>
              </button>

              {/* Explicit AQI Scale Switcher (never mixes scales) */}
              <div
                role="group"
                aria-label="Select AQI scale"
                className="inline-flex rounded-xl border border-slate-700 bg-[#0B1E36] p-0.5"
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
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                        active
                          ? "bg-cyan-500 text-slate-950 shadow-sm"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      {option === "us_aqi" ? "US AQI" : "European AQI"}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoading}
                aria-label="Refresh air quality forecast"
                className="hidden items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0B1E36] px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-400/60 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-50 lg:inline-flex"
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

        {/* Preset quick chips & geolocation notice */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Cities:
            </span>
            {PRESET_LOCATIONS.map((preset) => {
              const isSelected =
                preset.name === location.name &&
                Math.abs(preset.latitude - location.latitude) < 0.05;
              return (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => handleChoose(preset)}
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    isSelected
                      ? "bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/50"
                      : "bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
          {geoError && (
            <p role="status" className="text-xs text-amber-300">
              {geoError}
            </p>
          )}
        </div>
      </div>
    </header>
  );
}
