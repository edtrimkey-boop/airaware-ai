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
import { useCitySearch } from "@/lib/use-city-search";
import type { GeoLocation } from "@/lib/types";

interface LocationPickerProps {
  location: GeoLocation;
  onSelectLocation: (loc: GeoLocation) => void;
}

/**
 * Keyboard-accessible location switcher supporting city search, presets, and geolocation.
 */
export function LocationPicker({
  location,
  onSelectLocation,
}: LocationPickerProps) {
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const {
    query,
    results,
    searching,
    searchError,
    geolocating,
    geoError,
    updateQuery,
    clearSearch,
    requestCurrentLocation,
  } = useCitySearch();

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

  const displayedList =
    query.trim().length >= 2 ? results : [...PRESET_LOCATIONS];

  const handleChoose = (loc: GeoLocation) => {
    onSelectLocation(loc);
    clearSearch();
    setActiveIndex(-1);
    setPopoverOpen(false);
    triggerRef.current?.focus();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setPopoverOpen(false);
      triggerRef.current?.focus();
      return;
    }
    if (!popoverOpen || displayedList.length === 0) return;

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
    }
  };

  const activeDescendantId =
    activeIndex >= 0 ? `app-city-opt-${activeIndex}` : undefined;

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={popoverOpen}
        onClick={() => {
          setPopoverOpen((prev) => !prev);
          setTimeout(() => inputRef.current?.focus(), 20);
        }}
        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-left text-xs shadow-2xs transition hover:border-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
      >
        <MapPin className="h-3.5 w-3.5 shrink-0 text-cyan-700" aria-hidden="true" />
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
              <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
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
                aria-activedescendant={activeDescendantId}
                value={query}
                onChange={(e) => {
                  updateQuery(e.target.value);
                  setActiveIndex(-1);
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
                      clearSearch();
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
                onClick={() => requestCurrentLocation(handleChoose)}
                disabled={geolocating}
                className="inline-flex items-center gap-1.5 rounded-md bg-cyan-50 px-2.5 py-1 text-[11px] font-semibold text-cyan-800 transition hover:bg-cyan-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:opacity-60"
              >
                {geolocating ? (
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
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
                        id={`app-city-opt-${idx}`}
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
