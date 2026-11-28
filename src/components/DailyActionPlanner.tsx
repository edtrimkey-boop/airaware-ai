"use client";

import {
  Bike,
  Clock,
  Footprints,
  Leaf,
  Route,
  Sun,
  TriangleAlert,
} from "lucide-react";
import { classifyAqi, SCALE_METADATA } from "@/lib/aqi";
import {
  findBestOutdoorWindow,
  findPeakSmogHour,
  formatHourLabel,
  getScaleAqiValue,
} from "@/lib/air-quality";
import type { AirQualitySummary, AqiScale } from "@/lib/types";

interface DailyActionPlannerProps {
  summary: AirQualitySummary | null;
  scale: AqiScale;
}

export function DailyActionPlanner({ summary, scale }: DailyActionPlannerProps) {
  const scaleMeta = SCALE_METADATA[scale];
  const bestWindow = summary
    ? findBestOutdoorWindow(summary.hourlyNext24, scale)
    : null;
  const peakHour = summary
    ? findPeakSmogHour(summary.hourlyNext24, scale)
    : null;
  const peakVal = getScaleAqiValue(peakHour, scale);
  const currentAqi = getScaleAqiValue(summary?.current ?? null, scale);
  const isElevated =
    currentAqi !== null && (scale === "us_aqi" ? currentAqi > 100 : currentAqi > 40);

  const lowEmissionRoutines = [
    {
      icon: Route,
      title: "Trip-chain & choose quieter side streets",
      detail:
        "Combine school runs and grocery errands into one midday trip, and walk or cycle one block back from arterial roads where diesel NO₂ and brake dust concentrate.",
    },
    {
      icon: Bike,
      title: isElevated
        ? "Transit or carpool instead of solo cold-start drives"
        : "Walk, cycle, or use public transit for short trips",
      detail: isElevated
        ? "Cold vehicle engines emit disproportionately high particulates and CO during the first few minutes in winter air. Sharing rides or taking rail/electric transit reduces street-level buildup."
        : "Short trips under 3 km produce the highest per-km cold-start emissions—active travel or transit helps keep neighborhood air cleaner.",
    },
    {
      icon: Leaf,
      title: "Avoid engine idling & outdoor burning",
      detail:
        "Turn off engines while waiting at school gates or crossings, and avoid burning garden waste or trash during stagnant winter inversions.",
    },
  ];

  return (
    <section
      id="planner"
      aria-labelledby="planner-heading"
      className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-700">
          <Footprints className="h-4 w-4" aria-hidden="true" />
          <span>Daily Air Action Planner</span>
        </div>
        <h2
          id="planner-heading"
          className="mt-1 text-xl font-bold tracking-tight text-slate-900"
        >
          Smart Outdoor Windows &amp; Low-Emission Routines
        </h2>
        <p className="text-sm text-slate-600">
          Derived directly from the next 24 hours of {scaleMeta.name} forecast data for{" "}
          {summary?.location.name ?? "your location"}.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Best outdoor window card */}
        <div className="rounded-2xl border border-cyan-200 bg-gradient-to-br from-cyan-50/70 to-white p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-100 px-3 py-1 text-xs font-semibold text-cyan-900">
              <Sun className="h-3.5 w-3.5 text-cyan-700" aria-hidden="true" />
              Best Outdoor Window (Next 24h)
            </span>
            {bestWindow && (
              <span className="font-mono text-xs font-semibold text-cyan-800">
                Avg {bestWindow.avgAqi} {scaleMeta.name}
              </span>
            )}
          </div>

          {bestWindow ? (
            <div className="mt-4 space-y-2.5">
              <div className="flex items-baseline gap-2">
                <Clock className="h-5 w-5 shrink-0 text-cyan-700" aria-hidden="true" />
                <p className="font-mono text-2xl font-bold text-slate-950">
                  {formatHourLabel(bestWindow.startTime)} –{" "}
                  {formatHourLabel(bestWindow.endTime)}
                </p>
              </div>
              <p className="text-sm leading-relaxed text-slate-700">
                {bestWindow.qualityNote}
              </p>
              <p className="text-xs text-slate-500">
                Why this window: Lowest daytime {scaleMeta.name} trough (peak{" "}
                {Math.round(bestWindow.peakAqi)}
                {bestWindow.avgPm25 !== null
                  ? `, avg PM₂.₅ ${bestWindow.avgPm25} μg/m³`
                  : ""}
                ) when midday warmth helps disperse trapped ground-level smog.
              </p>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              Outdoor window calculation will appear once hourly forecast data loads.
            </p>
          )}
        </div>

        {/* Peak smog caution card */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
              <TriangleAlert className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
              Peak Pollution Period (Next 24h)
            </span>
            {peakVal !== null && (
              <span className="font-mono text-xs font-semibold text-slate-700">
                Peak {Math.round(peakVal)} {scaleMeta.name}
              </span>
            )}
          </div>

          {peakHour && peakVal !== null ? (
            <div className="mt-4 space-y-2.5">
              <p className="font-mono text-2xl font-bold text-slate-950">
                Around {formatHourLabel(peakHour.time)}
              </p>
              <p className="text-sm leading-relaxed text-slate-700">
                Forecast reaches{" "}
                <strong>
                  {Math.round(peakVal)} ({classifyAqi(peakVal, scale)?.label ?? scaleMeta.name})
                </strong>
                {peakHour.pm2_5 !== null
                  ? ` with PM₂.₅ near ${peakHour.pm2_5} μg/m³.`
                  : "."}
              </p>
              <p className="text-xs text-slate-600">
                Shift intense jogging, children&apos;s outdoor sports, or prolonged roadside commutes away from this peak; wear an N95/FFP2 respirator if air reaches Unhealthy / Poor tiers.
              </p>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              Peak smog hour unavailable until hourly forecast data loads.
            </p>
          )}
        </div>
      </div>

      {/* Low-emission routines */}
      <div className="grid gap-4 md:grid-cols-3">
        {lowEmissionRoutines.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {item.detail}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
