"use client";

import {
  AlertTriangle,
  Clock,
  Droplets,
  Info,
  MapPin,
  RefreshCw,
  Sun,
  Thermometer,
  Wind,
} from "lucide-react";
import { classifyAqi, getBandsForScale, SCALE_METADATA } from "@/lib/aqi";
import {
  findBestOutdoorWindow,
  findPeakSmogHour,
  formatHourLabel,
  getScaleAqiValue,
} from "@/lib/air-quality";
import type { AirQualitySummary, AqiScale, GeoLocation } from "@/lib/types";

interface CurrentAqiHeroProps {
  location: GeoLocation;
  summary: AirQualitySummary | null;
  scale: AqiScale;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

function getSpectrumPositionPct(value: number | null, scale: AqiScale): number {
  if (value === null || !Number.isFinite(value) || value < 0) return 0;
  const ceiling = scale === "us_aqi" ? 350 : 120;
  return Math.min(Math.max((value / ceiling) * 100, 2), 98);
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
  const bands = getBandsForScale(scale);
  const currentAqi = getScaleAqiValue(summary?.current ?? null, scale);
  const band = classifyAqi(currentAqi, scale);
  const bestWindow = summary
    ? findBestOutdoorWindow(summary.hourlyNext24, scale)
    : null;
  const peakHour = summary
    ? findPeakSmogHour(summary.hourlyNext24, scale)
    : null;
  const peakAqi = getScaleAqiValue(peakHour, scale);

  const locationSubtitle = [location.admin1, location.country]
    .filter(Boolean)
    .join(", ");

  if (isLoading && !summary) {
    return (
      <section
        aria-label="Loading air quality overview"
        className="rounded-2xl border border-slate-800 bg-[#071426] p-6 text-white sm:p-8"
      >
        <div className="animate-pulse space-y-6">
          <div className="flex items-center justify-between">
            <div className="h-5 w-52 rounded bg-slate-800" />
            <div className="h-5 w-36 rounded bg-slate-800" />
          </div>
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="h-40 rounded-xl bg-slate-800/70 lg:col-span-5" />
            <div className="h-40 rounded-xl bg-slate-800/70 lg:col-span-7" />
          </div>
        </div>
      </section>
    );
  }

  if (error && !summary) {
    return (
      <section
        aria-label="Air quality error state"
        className="rounded-2xl border border-rose-500/40 bg-[#071426] p-6 text-white sm:p-8"
      >
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="mt-0.5 h-5 w-5 shrink-0 text-rose-400"
              aria-hidden="true"
            />
            <div>
              <h1 className="text-base font-semibold text-white">
                Unable to load forecast for {location.name}
              </h1>
              <p className="mt-1 text-sm text-slate-300">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Try again
          </button>
        </div>
      </section>
    );
  }

  const markerPct = getSpectrumPositionPct(currentAqi, scale);

  return (
    <section
      aria-labelledby="current-aqi-heading"
      className="rounded-2xl border border-slate-800/90 bg-gradient-to-b from-[#071426] to-[#0B1E36] p-6 text-white shadow-sm sm:p-8"
    >
      {error && summary && (
        <div
          role="alert"
          className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-100"
        >
          <span>
            Refresh failed: {error}. Showing cached forecast from{" "}
            {new Date(summary.fetchedAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
            .
          </span>
          <button
            type="button"
            onClick={onRetry}
            className="font-semibold text-amber-200 underline hover:text-white"
          >
            Retry
          </button>
        </div>
      )}

      {/* Top Metadata Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
            <MapPin className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
            {location.name}
            {locationSubtitle ? (
              <span className="font-normal text-slate-300">
                · {locationSubtitle}
              </span>
            ) : null}
          </span>
          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
            {location.latitude.toFixed(2)}°, {location.longitude.toFixed(2)}°
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 tabular-nums">
          {summary?.weather && (
            <div className="flex items-center gap-3 border-r border-white/10 pr-3">
              {summary.weather.temperatureC !== null && (
                <span className="inline-flex items-center gap-1">
                  <Thermometer
                    className="h-3.5 w-3.5 text-cyan-400"
                    aria-hidden="true"
                  />
                  {summary.weather.temperatureC}°C
                </span>
              )}
              {summary.weather.windSpeedKmh !== null && (
                <span className="inline-flex items-center gap-1">
                  <Wind
                    className="h-3.5 w-3.5 text-cyan-400"
                    aria-hidden="true"
                  />
                  {summary.weather.windSpeedKmh} km/h
                </span>
              )}
              {summary.weather.humidityPct !== null && (
                <span className="inline-flex items-center gap-1">
                  <Droplets
                    className="h-3.5 w-3.5 text-cyan-400"
                    aria-hidden="true"
                  />
                  {summary.weather.humidityPct}%
                </span>
              )}
            </div>
          )}

          {summary?.current && (
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <Clock className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              {formatHourLabel(summary.current.time)} ({summary.timezoneAbbreviation})
            </span>
          )}
        </div>
      </div>

      {/* Main Split */}
      <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Primary AQI Score + Spectrum Bar */}
        <div className="space-y-5 lg:col-span-5">
          <h1 id="current-aqi-heading" className="sr-only">
            Current air quality for {location.name}
          </h1>

          <div className="flex items-end gap-5">
            <div className="font-mono text-6xl font-bold leading-none tracking-tight text-white tabular-nums sm:text-7xl">
              {currentAqi !== null ? Math.round(currentAqi) : "—"}
            </div>
            <div className="space-y-2 pb-1">
              <div className="flex items-center gap-2">
                <span className="rounded border border-cyan-400/35 bg-cyan-500/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-200">
                  {scaleMeta.name}
                </span>
                <span className="text-[11px] text-slate-400">
                  {scaleMeta.rangeLabel}
                </span>
              </div>

              {band ? (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-semibold ${band.badgeBg} ${band.badgeText} ${band.badgeBorder}`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: band.accentHex }}
                    aria-hidden="true"
                  />
                  {band.label}
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-slate-700 bg-slate-800 px-3 py-0.5 text-xs font-medium text-slate-300">
                  Index unavailable
                </span>
              )}
            </div>
          </div>

          {/* Spectrum Bar */}
          <div className="space-y-1.5 pt-1">
            <div
              className="relative h-2.5 w-full overflow-visible rounded-full bg-slate-800"
              aria-hidden="true"
            >
              <div className="grid h-full w-full grid-cols-6 overflow-hidden rounded-full">
                {bands.map((b) => (
                  <div
                    key={b.label}
                    className="h-full"
                    style={{ backgroundColor: b.accentHex, opacity: 0.85 }}
                  />
                ))}
              </div>
              {currentAqi !== null && (
                <div
                  className="absolute -top-1 h-4.5 w-1.5 -translate-x-1/2 rounded-full border border-slate-950 bg-white shadow"
                  style={{ left: `${markerPct}%` }}
                />
              )}
            </div>
            <div className="flex justify-between text-[10px] font-medium text-slate-400 tabular-nums">
              <span>{bands[0].shortLabel}</span>
              <span>{bands[2].shortLabel}</span>
              <span>{bands[5].shortLabel}</span>
            </div>
          </div>

          {/* 3-stat quick telemetry row */}
          <div className="grid grid-cols-3 gap-2.5 pt-1">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
              <span className="block text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Cleanest 2h
              </span>
              <span className="mt-1 block font-mono text-xs font-semibold text-cyan-200 tabular-nums">
                {bestWindow
                  ? `${formatHourLabel(bestWindow.startTime).replace(":00 ", "")}–${formatHourLabel(bestWindow.endTime).replace(":00 ", "")}`
                  : "—"}
              </span>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
              <span className="block text-[10px] font-medium uppercase tracking-wider text-slate-400">
                Peak Smog
              </span>
              <span className="mt-1 block font-mono text-xs font-semibold text-white tabular-nums">
                {peakHour && peakAqi !== null
                  ? `${formatHourLabel(peakHour.time).replace(":00 ", "")} (${Math.round(peakAqi)})`
                  : "—"}
              </span>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
              <span className="block text-[10px] font-medium uppercase tracking-wider text-slate-400">
                PM₂.₅ Now
              </span>
              <span className="mt-1 block font-mono text-xs font-semibold text-white tabular-nums">
                {summary?.current?.pm2_5 !== null &&
                summary?.current?.pm2_5 !== undefined
                  ? `${summary.current.pm2_5} μg/m³`
                  : "—"}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Health Interpretation + Outdoor/Sensitive Advice + Attribution */}
        <div className="space-y-3.5 lg:col-span-7">
          <div className="rounded-xl border border-white/10 bg-white/[0.05] p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              Health Interpretation ({scaleMeta.name})
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-100">
              {band
                ? band.healthGuidance
                : "Current AQI forecast value is unavailable for this hour."}
            </p>

            {band && (
              <div className="mt-4 grid gap-3 border-t border-white/10 pt-3.5 sm:grid-cols-2">
                <div>
                  <span className="block text-[11px] font-semibold text-white">
                    Sensitive groups
                  </span>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                    {band.sensitiveGuidance}
                  </p>
                </div>
                <div>
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-cyan-200">
                    <Sun className="h-3 w-3" aria-hidden="true" />
                    Outdoor guidance
                  </span>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                    {band.outdoorAdvice}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-slate-900/50 px-4 py-3 text-xs text-slate-300">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400"
              aria-hidden="true"
            />
            <div className="space-y-0.5 leading-relaxed">
              <p className="text-slate-200">{summary?.modelResolutionNote}</p>
              <p className="text-[11px] text-slate-400">
                Data:{" "}
                <a
                  href="https://open-meteo.com/en/docs/air-quality-api"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyan-300 underline decoration-cyan-500/40 hover:text-cyan-200"
                >
                  Open-Meteo Air Quality &amp; Weather APIs
                </a>{" "}
                (CC BY 4.0) · Copernicus Atmosphere Monitoring Service (CAMS).
                {summary?.fetchedAt
                  ? ` Updated ${new Date(summary.fetchedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`
                  : ""}
              </p>
            </div>
          </div>
        </div>
      </div>

      {summary && summary.dataGaps.length > 0 && (
        <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-100">
          <strong>Unavailable fields:</strong> {summary.dataGaps.join(" ")}
        </div>
      )}
    </section>
  );
}
