"use client";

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
  return (
    <section aria-labelledby="pollutants-heading" className="space-y-4">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="pollutants-heading"
            className="text-xl font-bold tracking-tight text-slate-900"
          >
            Current Pollutant Concentrations
          </h2>
          <p className="text-sm text-slate-600">
            Hourly surface concentration estimates vs. World Health Organization (WHO) reference guidelines.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {POLLUTANT_ORDER.map((key) => {
          const def = POLLUTANT_DEFINITIONS[key];
          const value = summary?.current?.[key] ?? null;
          const unit = summary?.pollutantUnits[key] ?? def.defaultUnit;
          const guideline = def.who24hOrShortGuideline;
          const ratio =
            value !== null && guideline ? Math.min((value / guideline) * 100, 100) : 0;
          const exceedsGuideline =
            value !== null && guideline ? value > guideline : false;

          return (
            <article
              key={key}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-cyan-300/80"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-800">
                    {def.formula}
                  </span>
                  {value !== null && guideline && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        exceedsGuideline
                          ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                          : "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                      }`}
                    >
                      {exceedsGuideline
                        ? `${(value / guideline).toFixed(1)}× WHO`
                        : "Within WHO"}
                    </span>
                  )}
                </div>

                <h3 className="mt-3 text-sm font-semibold text-slate-900">
                  {def.name}
                </h3>

                <div className="mt-2 flex items-baseline gap-1.5">
                  {isLoading && !summary ? (
                    <span className="h-8 w-20 animate-pulse rounded bg-slate-200" />
                  ) : (
                    <>
                      <span className="font-mono text-2xl font-bold text-slate-950">
                        {value !== null ? value.toLocaleString() : "Unavailable"}
                      </span>
                      {value !== null && (
                        <span className="text-xs font-medium text-slate-500">
                          {unit}
                        </span>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {guideline && (
                  <div className="space-y-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${
                          exceedsGuideline ? "bg-amber-500" : "bg-cyan-600"
                        }`}
                        style={{ width: `${value !== null ? Math.max(ratio, 6) : 0}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-500">{def.guidelineLabel}</p>
                  </div>
                )}
                <p className="text-xs leading-relaxed text-slate-600">
                  {def.winterRole}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
