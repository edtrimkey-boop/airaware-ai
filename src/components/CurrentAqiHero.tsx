"use client";

import {
  AlertTriangle,
  Clock,
  Info,
  MapPin,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import { classifyAqi, SCALE_METADATA } from "@/lib/aqi";
import { formatHourLabel, getScaleAqiValue } from "@/lib/air-quality";
import type { AirQualitySummary, AqiScale, GeoLocation } from "@/lib/types";

interface CurrentAqiHeroProps {
  location: GeoLocation;
  summary: AirQualitySummary | null;
  scale: AqiScale;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function CurrentAqiHero({
  location,
  summary,
  scale,
  isLoading,
  error,
  onRetry,
}: CurrentAqiHeroProps) {
  const scaleMeta = SCALE_METADATA[scale];
  const currentAqi = getScaleAqiValue(summary?.current ?? null, scale);
  const band = classifyAqi(currentAqi, scale);

  const locationSubtitle = [location.admin1, location.country]
    .filter(Boolean)
    .join(", ");

  if (isLoading && !summary) {
    return (
      <section
        aria-label="Loading air quality overview"
        className="rounded-3xl bg-gradient-to-br from-[#071426] via-[#0B1E36] to-[#0E2747] p-6 text-white shadow-xl sm:p-8"
      >
        <div className="animate-pulse space-y-5">
          <div className="h-5 w-48 rounded bg-slate-700/70" />
          <div className="grid gap-6 md:grid-cols-12">
            <div className="h-36 rounded-2xl bg-slate-800/70 md:col-span-5" />
            <div className="h-36 rounded-2xl bg-slate-800/70 md:col-span-7" />
          </div>
        </div>
      </section>
    );
  }

  if (error && !summary) {
    return (
      <section
        aria-label="Air quality error state"
        className="rounded-3xl border border-rose-500/40 bg-[#071426] p-6 text-white shadow-xl sm:p-8"
      >
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-rose-400" aria-hidden="true" />
            <div>
              <h1 className="text-lg font-semibold text-white">
                Unable to load forecast for {location.name}
              </h1>
              <p className="mt-1 text-sm text-slate-300">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="current-aqi-heading"
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#071426] via-[#0B1E36] to-[#102A49] p-6 text-white shadow-xl sm:p-8"
    >
      {/* Restrained atmospheric glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-500/15 blur-3xl"
      />

      {error && summary && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-4 py-2.5 text-xs text-amber-100"
        >
          <span>Refresh warning: {error}. Showing most recently loaded forecast.</span>
          <button
            type="button"
            onClick={onRetry}
            className="font-semibold text-amber-200 underline hover:text-white"
          >
            Retry
          </button>
        </div>
      )}

      <div className="relative grid gap-6 lg:grid-cols-12 lg:items-center">
        {/* Left column: Location + AQI number + clear scale label */}
        <div className="lg:col-span-5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-cyan-200">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 font-medium">
              <MapPin className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
              {location.name}
              {locationSubtitle ? ` · ${locationSubtitle}` : ""}
            </span>
            <span className="font-mono text-[11px] text-slate-300">
              {location.latitude.toFixed(2)}°, {location.longitude.toFixed(2)}°
            </span>
          </div>

          <div className="mt-5 flex items-baseline gap-4">
            <div className="font-mono text-6xl font-bold tracking-tight text-white sm:text-7xl">
              {currentAqi !== null ? Math.round(currentAqi) : "—"}
            </div>
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2">
                <span className="rounded-md border border-cyan-400/40 bg-cyan-500/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-200">
                  {scaleMeta.name}
                </span>
                <span className="text-xs text-slate-300">{scaleMeta.rangeLabel}</span>
              </div>
              <div>
                {band ? (
                  <span
                    className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-semibold ${band.badgeBg} ${band.badgeText} ${band.badgeBorder}`}
                  >
                    {band.label}
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full border border-slate-600 bg-slate-800 px-3 py-1 text-sm font-medium text-slate-300">
                    Index unavailable
                  </span>
                )}
              </div>
            </div>
          </div>

          <h1 id="current-aqi-heading" className="sr-only">
            Current air quality for {location.name}
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-300">
            {summary?.current && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                Forecast hour: {formatHourLabel(summary.current.time)} (
                {summary.timezoneAbbreviation})
              </span>
            )}
            {summary?.fetchedAt && (
              <span>
                Updated{" "}
                {new Date(summary.fetchedAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            )}
          </div>
        </div>

        {/* Right column: Health interpretation + CAMS transparency */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm">
            <div className="flex items-start gap-3">
              <ShieldAlert
                className="mt-0.5 h-5 w-5 shrink-0 text-cyan-300"
                aria-hidden="true"
              />
              <div className="space-y-2">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-cyan-200">
                  Health Interpretation ({scaleMeta.name})
                </h2>
                <p className="text-sm leading-relaxed text-slate-100">
                  {band
                    ? band.healthGuidance
                    : "Current AQI forecast value is unavailable for this hour."}
                </p>
                {band && (
                  <p className="text-xs leading-relaxed text-slate-300">
                    <strong className="font-semibold text-white">
                      Sensitive groups:
                    </strong>{" "}
                    {band.sensitiveGuidance}
                  </p>
                )}
                {band && (
                  <p className="text-xs leading-relaxed text-cyan-100/90">
                    <strong className="font-semibold text-cyan-200">
                      Outdoor guidance:
                    </strong>{" "}
                    {band.outdoorAdvice}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-slate-700/80 bg-slate-900/60 px-4 py-3 text-xs text-slate-300">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" aria-hidden="true" />
            <div className="space-y-1">
              <p>{summary?.modelResolutionNote}</p>
              <p className="text-slate-400">
                Source:{" "}
                <a
                  href="https://open-meteo.com/en/docs/air-quality-api"
                  target="_blank"
                  rel="noreferrer"
                  className="text-cyan-300 underline decoration-cyan-500/40 hover:text-cyan-200"
                >
                  Open-Meteo Air Quality API
                </a>{" "}
                (CC BY 4.0) · Copernicus Atmosphere Monitoring Service (CAMS).
              </p>
            </div>
          </div>
        </div>
      </div>

      {summary && summary.dataGaps.length > 0 && (
        <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-100">
          <strong>Data availability notice:</strong> {summary.dataGaps.join(" ")}
        </div>
      )}
    </section>
  );
}
