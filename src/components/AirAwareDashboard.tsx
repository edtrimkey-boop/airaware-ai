"use client";

import { useEffect, useState } from "react";
import { CurrentAqiHero } from "./CurrentAqiHero";
import { DailyActionPlanner } from "./DailyActionPlanner";
import { ForecastSection } from "./ForecastSection";
import { GeminiAssistant } from "./GeminiAssistant";
import { HeaderLocationBar } from "./HeaderLocationBar";
import { ImpactExplainer } from "./ImpactExplainer";
import { IndoorAirCoach } from "./IndoorAirCoach";
import { PollutantGrid } from "./PollutantGrid";
import { DEFAULT_LOCATION } from "@/lib/presets";
import type { AirQualitySummary, AqiScale, GeoLocation } from "@/lib/types";

const SECTION_LINKS = [
  { href: "#top", label: "Overview" },
  { href: "#forecast", label: "24h & 5-Day Forecast" },
  { href: "#planner", label: "Action Planner" },
  { href: "#indoor-coach", label: "Indoor Coach" },
  { href: "#assistant", label: "AI Assistant" },
  { href: "#impact", label: "Explain Impact" },
];

export function AirAwareDashboard() {
  const [location, setLocation] = useState<GeoLocation>(DEFAULT_LOCATION);
  const [scale, setScale] = useState<AqiScale>("us_aqi");
  const [summary, setSummary] = useState<AirQualitySummary | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const handleSelectLocation = (loc: GeoLocation) => {
    setIsLoading(true);
    setError(null);
    setLocation(loc);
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
          setError("Network error while loading Open-Meteo air quality data.");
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
    <div id="top" className="min-h-screen bg-[#F4F7FA] text-slate-900">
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
        onScaleChange={(nextScale) => setScale(nextScale)}
        onRefresh={handleRefresh}
      />

      {/* Secondary section navigation */}
      <nav
        aria-label="Dashboard sections"
        className="border-b border-slate-200 bg-white/90 backdrop-blur-sm"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
          {SECTION_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>

      <main
        id="main-content"
        className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
      >
        <CurrentAqiHero
          location={location}
          summary={summary}
          scale={scale}
          isLoading={isLoading}
          error={error}
          onRetry={handleRefresh}
        />

        <PollutantGrid summary={summary} isLoading={isLoading} />

        <ForecastSection
          summary={summary}
          scale={scale}
          isLoading={isLoading}
        />

        <DailyActionPlanner summary={summary} scale={scale} />

        <IndoorAirCoach summary={summary} scale={scale} />

        <GeminiAssistant
          key={`${location.name}-${location.latitude.toFixed(2)}-${location.longitude.toFixed(2)}`}
          location={location}
          summary={summary}
          scale={scale}
        />

        <ImpactExplainer scale={scale} />
      </main>

      <footer className="border-t border-slate-200 bg-white py-8 text-xs text-slate-600">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <p className="font-semibold text-slate-900">
              AirAware AI — Breathe smarter. Live better.
            </p>
            <p className="mt-1">
              Forecast data provided by{" "}
              <a
                href="https://open-meteo.com/en/docs/air-quality-api"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-cyan-700 underline hover:text-cyan-900"
              >
                Open-Meteo Air Quality API
              </a>{" "}
              (CC BY 4.0) using Copernicus Atmosphere Monitoring Service (CAMS) information.
            </p>
          </div>
          <p className="max-w-md text-slate-500">
            Regional atmospheric forecasts (~11 km Europe / ~45 km global) may differ from street-level ground sensors. Informational use only; not medical advice.
          </p>
        </div>
      </footer>
    </div>
  );
}
