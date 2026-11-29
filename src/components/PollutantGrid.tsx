"use client";

import { useState } from "react";
import { POLLUTANT_DEFINITIONS } from "@/lib/aqi";
import type { AirQualitySummary, PollutantKey } from "@/lib/types";

interface PollutantGridProps {
  summary: AirQualitySummary | null;
  isLoading: boolean;
}

const POLLUTANT_ORDER: PollutantKey[] = [
  "pm2_5",
  "pm10",
  "nitrogen_dioxide",
  "sulphur_dioxide",
  "ozone",
  "carbon_monoxide",
];

export function PollutantGrid({ summary, isLoading }: PollutantGridProps) {
  const [selectedKey, setSelectedKey] = useState<PollutantKey>("pm2_5");
  const activeDef = POLLUTANT_DEFINITIONS[selectedKey];

  return (
    <section
      aria-labelledby="pollutants-heading"
      className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6"
    >
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h2
              id="pollutants-heading"
              className="text-base font-bold tracking-tight text-slate-900"
            >
              Surface Pollutants
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Select a pollutant to inspect WHO reference &amp; winter sources.
            </p>
          </div>
          <span className="text-[11px] font-medium text-slate-400">
            Hourly μg/m³
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-2">
          {POLLUTANT_ORDER.map((key) => {
            const def = POLLUTANT_DEFINITIONS[key];
            const value = summary?.current?.[key] ?? null;
            const unit = summary?.pollutantUnits[key] ?? def.defaultUnit;
            const guideline = def.who24hOrShortGuideline;
            const ratio =
              value !== null && guideline
                ? Math.min((value / guideline) * 100, 100)
                : 0;
            const exceedsGuideline =
              value !== null && guideline ? value > guideline : false;
            const isSelected = selectedKey === key;

            return (
              <button
                key={key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedKey(key)}
                className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                  isSelected
                    ? "border-cyan-500 bg-cyan-50/40 ring-1 ring-cyan-500/30"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1.5">
                  <span className="font-mono text-xs font-bold text-slate-900">
                    {def.formula}
                  </span>
                  {value !== null && guideline ? (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                        exceedsGuideline
                          ? "bg-amber-100/80 text-amber-900"
                          : "bg-emerald-100/80 text-emerald-800"
                      }`}
                    >
                      {exceedsGuideline
                        ? `${(value / guideline).toFixed(1)}× WHO`
                        : "Within WHO"}
                    </span>
                  ) : null}
                </div>

                <div className="mt-2.5 flex items-baseline gap-1">
                  {isLoading && !summary ? (
                    <span className="h-6 w-14 animate-pulse rounded bg-slate-200" />
                  ) : (
                    <>
                      <span className="font-mono text-xl font-bold text-slate-950 tabular-nums">
                        {value !== null ? value.toLocaleString() : "—"}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {value !== null ? unit : "Unavailable"}
                      </span>
                    </>
                  )}
                </div>

                <div className="mt-2.5 w-full space-y-1">
                  <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${
                        exceedsGuideline ? "bg-amber-500" : "bg-cyan-600"
                      }`}
                      style={{
                        width: `${value !== null ? Math.max(ratio, 6) : 0}%`,
                      }}
                    />
                  </div>
                  <span className="block truncate text-[10px] text-slate-500">
                    {def.name}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Pollutant Detail Drawer */}
      <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-900">
            {activeDef.formula} · {activeDef.name}
          </span>
          <span className="text-[11px] font-medium text-slate-500">
            {activeDef.guidelineLabel}
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
          {activeDef.winterRole}
        </p>
        <p className="mt-1.5 text-[11px] text-slate-500">
          <strong className="font-semibold text-slate-700">Sources:</strong>{" "}
          {activeDef.sources}
        </p>
      </div>
    </section>
  );
}
