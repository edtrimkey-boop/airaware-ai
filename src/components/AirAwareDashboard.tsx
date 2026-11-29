"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { CurrentAqiHero } from "./CurrentAqiHero";
import { DailyActionPlanner } from "./DailyActionPlanner";
import { ForecastSection } from "./ForecastSection";
import { GeminiAssistant } from "./GeminiAssistant";
import { HeaderLocationBar } from "./HeaderLocationBar";
import { ImpactExplainer } from "./ImpactExplainer";
import { IndoorAirCoach } from "./IndoorAirCoach";
import { PollutantGrid } from "./PollutantGrid";
import { DEFAULT_LOCATION } from "@/lib/presets";
import { useIsOffline, useLocalStorageState } from "@/lib/use-local-storage";
import type { AirQualitySummary, AqiScale, GeoLocation } from "@/lib/types";

const LOCATION_STORAGE_KEY = "airaware_location_v1";
const SCALE_STORAGE_KEY = "airaware_scale_v1";

const SECTION_LINKS = [
  { href: "#top", label: "Overview" },
  { href: "#forecast", label: "Forecast & Pollutants" },
  { href: "#planner", label: "Action Planner" },
  { href: "#indoor-coach", label: "Indoor Coach" },
  { href: "#assistant", label: "Assistant" },
  { href: "#impact", label: "Impact Guide" },
];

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

export function AirAwareDashboard() {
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

  const handleSelectLocation = (loc: GeoLocation) => {
    setIsLoading(true);
    setError(null);
    setStoredLocation(loc);
  };

  const handleScaleChange = (nextScale: AqiScale) => {
    setStoredScale(nextScale);
  };

  const handleRefresh = () => {
    setIsLoading(true);
    setError(null);
    setRefreshNonce((n) => n + 1);
  };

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
        const data = (await res.json()) as AirQualitySummary & { error?: string };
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
    <div id="top" className="min-h-screen bg-[#F6F8FB] text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-cyan-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-950"
      >
        Skip to main content
      </a>

      <HeaderLocationBar
        location={location}
        scale={scale}
        isLoading={isLoading}
        onSelectLocation={handleSelectLocation}
        onScaleChange={handleScaleChange}
        onRefresh={handleRefresh}
      />

      {/* Secondary section jump bar */}
      <nav
        aria-label="Dashboard sections"
        className="border-b border-slate-200/80 bg-white/95 backdrop-blur-sm"
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-1.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-1 overflow-x-auto">
            {SECTION_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="shrink-0 rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
              >
                {item.label}
              </a>
            ))}
          </div>

          {isOffline && (
            <span
              role="status"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900"
            >
              <WifiOff className="h-3 w-3" aria-hidden="true" />
              Offline
            </span>
          )}
        </div>
      </nav>

      <main
        id="main-content"
        className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8"
      >
        {/* Band 1: Midnight-Navy Telemetry Hero */}
        <CurrentAqiHero
          location={location}
          summary={summary}
          scale={scale}
          isLoading={isLoading}
          error={error}
          onRetry={handleRefresh}
        />

        {/* Band 2: Asymmetric Forecast + Surface Pollutants */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ForecastSection
              summary={summary}
              scale={scale}
              isLoading={isLoading}
            />
          </div>
          <div className="lg:col-span-5">
            <PollutantGrid summary={summary} isLoading={isLoading} />
          </div>
        </div>

        {/* Band 3: Action Planner + Indoor Coach alongside Docked Assistant */}
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="space-y-6 lg:col-span-7">
            <DailyActionPlanner summary={summary} scale={scale} />
            <IndoorAirCoach summary={summary} scale={scale} />
          </div>
          <div className="lg:col-span-5">
            <GeminiAssistant
              key={`${location.name}-${location.latitude.toFixed(2)}-${location.longitude.toFixed(2)}`}
              location={location}
              summary={summary}
              scale={scale}
            />
          </div>
        </div>

        {/* Band 4: Science & Community Impact Reference */}
        <ImpactExplainer scale={scale} />
      </main>

      <footer className="mt-8 border-t border-slate-200/80 bg-white py-6 text-xs text-slate-600">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <p className="font-semibold text-slate-900">
              AirAware AI — Breathe smarter. Live better.
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Forecast &amp; weather data by{" "}
              <a
                href="https://open-meteo.com/en/docs/air-quality-api"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-cyan-700 underline hover:text-cyan-900"
              >
                Open-Meteo
              </a>{" "}
              (CC BY 4.0) using Copernicus Atmosphere Monitoring Service (CAMS).
            </p>
          </div>
          <p className="max-w-md text-[11px] text-slate-500">
            Regional atmospheric forecasts (~11 km Europe / ~45 km global) may differ from street-level ground monitors. Informational only; not medical advice.
          </p>
        </div>
      </footer>
    </div>
  );
}
