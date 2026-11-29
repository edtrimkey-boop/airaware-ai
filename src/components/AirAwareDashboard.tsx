"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  BookOpen,
  CalendarClock,
  LayoutDashboard,
  MessageSquare,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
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

type DashboardTab = "overview" | "forecast" | "actions" | "impact";

const TABS: ReadonlyArray<{
  id: DashboardTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "forecast", label: "Forecast", icon: CalendarClock },
  { id: "actions", label: "Action & Indoor", icon: ShieldCheck },
  { id: "impact", label: "Impact & Science", icon: BookOpen },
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

  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [assistantOpen, setAssistantOpen] = useState(false);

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

  const switchTab = (tab: DashboardTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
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
    <div id="top" className="min-h-screen bg-[#F6F8FB] pb-20 text-slate-900">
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

      {/* App Tab Bar */}
      <div className="border-b border-slate-200/85 bg-white/95 backdrop-blur-sm md:sticky md:top-[53px] md:z-30">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div
            role="tablist"
            aria-label="AirAware workspace views"
            className="flex items-center gap-1 overflow-x-auto"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`tab-${tab.id}`}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  aria-controls={`panel-${tab.id}`}
                  onClick={() => switchTab(tab.id)}
                  className={`relative inline-flex shrink-0 items-center gap-1.5 px-3 py-3 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                    isSelected
                      ? "text-slate-950"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${
                      isSelected ? "text-cyan-700" : "text-slate-400"
                    }`}
                    aria-hidden="true"
                  />
                  <span>{tab.label}</span>
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-cyan-600"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {isOffline && (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900"
              >
                <WifiOff className="h-3 w-3" aria-hidden="true" />
                Offline
              </span>
            )}
            <button
              type="button"
              onClick={() => setAssistantOpen(true)}
              className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:border-cyan-400 hover:bg-cyan-50/50 hover:text-slate-950 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 sm:inline-flex"
            >
              <MessageSquare
                className="h-3.5 w-3.5 text-cyan-700"
                aria-hidden="true"
              />
              <span>Ask AI</span>
            </button>
          </div>
        </div>
      </div>

      {/* Active Tab Panel */}
      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
      >
        {activeTab === "overview" && (
          <div
            id="panel-overview"
            role="tabpanel"
            aria-labelledby="tab-overview"
            className="space-y-6"
          >
            <CurrentAqiHero
              location={location}
              summary={summary}
              scale={scale}
              isLoading={isLoading}
              error={error}
              onRetry={handleRefresh}
            />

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

            {/* Quick Navigation Cards to Action & Indoor / Assistant */}
            <div className="grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => switchTab("actions")}
                className="group flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-cyan-400/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
              >
                <div className="flex items-start gap-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Daily Action Plan &amp; Indoor Air Coach
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Optimal outdoor hours, low-emission commuting, and home ventilation/HEPA guidance.
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-700"
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={() => setAssistantOpen(true)}
                className="group flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-cyan-400/80 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
              >
                <div className="flex items-start gap-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#071426] text-cyan-400">
                    <Activity className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Ask AirAware Assistant about {location.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Get personalized answers grounded strictly in today&apos;s live readings and 5-day forecast.
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-700"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
        )}

        {activeTab === "forecast" && (
          <div
            id="panel-forecast"
            role="tabpanel"
            aria-labelledby="tab-forecast"
            className="space-y-6"
          >
            <ForecastSection
              summary={summary}
              scale={scale}
              isLoading={isLoading}
            />
            <DailyActionPlanner summary={summary} scale={scale} />
          </div>
        )}

        {activeTab === "actions" && (
          <div
            id="panel-actions"
            role="tabpanel"
            aria-labelledby="tab-actions"
            className="grid gap-6 lg:grid-cols-12 lg:items-start"
          >
            <div className="lg:col-span-6">
              <DailyActionPlanner summary={summary} scale={scale} />
            </div>
            <div className="lg:col-span-6">
              <IndoorAirCoach summary={summary} scale={scale} />
            </div>
          </div>
        )}

        {activeTab === "impact" && (
          <div
            id="panel-impact"
            role="tabpanel"
            aria-labelledby="tab-impact"
          >
            <ImpactExplainer scale={scale} />
          </div>
        )}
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

      {/* Persistent Floating AI Widget */}
      <GeminiAssistant
        key={`${location.name}-${location.latitude.toFixed(2)}-${location.longitude.toFixed(2)}`}
        location={location}
        summary={summary}
        scale={scale}
        isOpen={assistantOpen}
        onOpenChange={setAssistantOpen}
      />
    </div>
  );
}
