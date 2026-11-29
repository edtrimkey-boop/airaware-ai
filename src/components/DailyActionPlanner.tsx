"use client";

import {
  Bike,
  Clock,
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
      className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h2
            id="planner-heading"
            className="text-base font-bold tracking-tight text-slate-900"
          >
            Daily Air Action Planner
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Forecast-derived outdoor windows and lower-emission routines for{" "}
            {summary?.location.name ?? "your location"}.
          </p>
        </div>
        <span className="text-[11px] font-medium text-slate-400">
          {scaleMeta.name}
        </span>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2">
        {/* Best outdoor window */}
        <div className="rounded-xl border border-cyan-200/80 bg-cyan-50/40 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-900">
              <Sun className="h-3.5 w-3.5 text-cyan-700" aria-hidden="true" />
              Best Outdoor Window
            </span>
            {bestWindow && (
              <span className="font-mono text-[11px] font-semibold text-cyan-800 tabular-nums">
                Avg {bestWindow.avgAqi}
              </span>
            )}
          </div>

          {bestWindow ? (
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-cyan-700" aria-hidden="true" />
                <p className="font-mono text-lg font-bold text-slate-950 tabular-nums">
                  {formatHourLabel(bestWindow.startTime)} –{" "}
                  {formatHourLabel(bestWindow.endTime)}
                </p>
              </div>
              <p className="text-xs leading-relaxed text-slate-700">
                {bestWindow.qualityNote}
              </p>
              <p className="text-[11px] text-slate-500">
                Peak {Math.round(bestWindow.peakAqi)} {scaleMeta.name}
                {bestWindow.avgPm25 !== null
                  ? ` · Avg PM₂.₅ ${bestWindow.avgPm25} μg/m³`
                  : ""}
              </p>
            </div>
          ) : (
            <p className="mt-3 text-xs text-slate-500">
              Waiting for hourly forecast data.
            </p>
          )}
        </div>

        {/* Peak smog caution */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <TriangleAlert
                className="h-3.5 w-3.5 text-amber-600"
                aria-hidden="true"
              />
              Peak Smog Window
            </span>
            {peakVal !== null && (
              <span className="font-mono text-[11px] font-semibold text-slate-700 tabular-nums">
                Peak {Math.round(peakVal)}
              </span>
            )}
          </div>

          {peakHour && peakVal !== null ? (
            <div className="mt-3 space-y-1.5">
              <p className="font-mono text-lg font-bold text-slate-950 tabular-nums">
                Around {formatHourLabel(peakHour.time)}
              </p>
              <p className="text-xs leading-relaxed text-slate-700">
                Reaches{" "}
                <strong className="font-semibold text-slate-900">
                  {Math.round(peakVal)} (
                  {classifyAqi(peakVal, scale)?.label ?? scaleMeta.name})
                </strong>
                {peakHour.pm2_5 !== null
                  ? ` with PM₂.₅ near ${peakHour.pm2_5} μg/m³.`
                  : "."}
              </p>
              <p className="text-[11px] text-slate-500">
                Avoid heavy exercise or prolonged roadside exposure; use an N95/FFP2 respirator if air reaches Poor/Unhealthy tiers.
              </p>
            </div>
          ) : (
            <p className="mt-3 text-xs text-slate-500">
              Waiting for hourly forecast data.
            </p>
          )}
        </div>
      </div>

      {/* Low-emission routines list */}
      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80">
        {lowEmissionRoutines.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="flex items-start gap-3 p-3.5">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                  {item.detail}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
