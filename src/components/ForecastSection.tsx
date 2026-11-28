"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CalendarDays, TrendingUp } from "lucide-react";
import { classifyAqi, getLightSurfaceBadgeClasses, SCALE_METADATA } from "@/lib/aqi";
import { formatHourLabel, getScaleAqiValue } from "@/lib/air-quality";
import type { AirQualitySummary, AqiScale } from "@/lib/types";

interface ForecastSectionProps {
  summary: AirQualitySummary | null;
  scale: AqiScale;
  isLoading: boolean;
}

type ChartMetric = "aqi" | "pm2_5";

interface ChartRow {
  time: string;
  shortHour: string;
  fullHour: string;
  aqi: number | null;
  pm2_5: number | null;
  pm10: number | null;
  no2: number | null;
}

export function ForecastSection({
  summary,
  scale,
  isLoading,
}: ForecastSectionProps) {
  const [metric, setMetric] = useState<ChartMetric>("aqi");
  const scaleMeta = SCALE_METADATA[scale];

  const chartData: ChartRow[] = (summary?.hourlyNext24 ?? []).map((pt) => ({
    time: pt.time,
    shortHour: pt.time.slice(11, 16),
    fullHour: formatHourLabel(pt.time),
    aqi: getScaleAqiValue(pt, scale),
    pm2_5: pt.pm2_5,
    pm10: pt.pm10,
    no2: pt.nitrogen_dioxide,
  }));

  const hasChartValues = chartData.some((row) =>
    metric === "aqi" ? row.aqi !== null : row.pm2_5 !== null
  );

  return (
    <section
      id="forecast"
      aria-labelledby="forecast-heading"
      className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-700">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
            <span>24-Hour &amp; 5-Day Forecast</span>
          </div>
          <h2
            id="forecast-heading"
            className="mt-1 text-xl font-bold tracking-tight text-slate-900"
          >
            How Air Quality Shifts Over Time
          </h2>
          <p className="text-sm text-slate-600">
            Plan around morning and evening winter inversion peaks using Open-Meteo hourly CAMS forecasts.
          </p>
        </div>

        <div
          role="group"
          aria-label="Chart metric toggle"
          className="inline-flex self-start rounded-xl border border-slate-200 bg-slate-50 p-1"
        >
          <button
            type="button"
            aria-pressed={metric === "aqi"}
            onClick={() => setMetric("aqi")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
              metric === "aqi"
                ? "bg-[#071426] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {scaleMeta.name}
          </button>
          <button
            type="button"
            aria-pressed={metric === "pm2_5"}
            onClick={() => setMetric("pm2_5")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
              metric === "pm2_5"
                ? "bg-[#071426] text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            PM₂.₅ (μg/m³)
          </button>
        </div>
      </div>

      {/* 24-hour chart */}
      <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-700">
            Next 24 Hours —{" "}
            {metric === "aqi"
              ? `${scaleMeta.name} (${scaleMeta.rangeLabel})`
              : "Fine Particulate Matter (PM₂.₅ in μg/m³)"}
          </span>
          {summary && (
            <span className="font-mono text-[11px] text-slate-500">
              Local time ({summary.timezoneAbbreviation})
            </span>
          )}
        </div>

        {isLoading && !summary ? (
          <div className="h-64 w-full animate-pulse rounded-xl bg-slate-200/70" />
        ) : !hasChartValues ? (
          <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-300 text-sm text-slate-500">
            Hourly forecast values are unavailable for this metric right now.
          </div>
        ) : (
          <div className="h-64 w-full" aria-label="Next 24 hours air quality chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="airAwareCyanFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0891B2" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#0891B2" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="shortHour"
                  tick={{ fontSize: 11, fill: "#475569" }}
                  tickLine={false}
                  axisLine={{ stroke: "#CBD5E1" }}
                  interval={2}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#475569" }}
                  tickLine={false}
                  axisLine={false}
                  width={44}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const row = payload[0].payload as ChartRow;
                    return (
                      <div className="rounded-xl border border-slate-700 bg-[#071426] px-3.5 py-2.5 text-xs text-white shadow-lg">
                        <p className="font-semibold text-cyan-300">{row.fullHour}</p>
                        <div className="mt-1.5 space-y-1 font-mono">
                          <p>
                            {scaleMeta.name}:{" "}
                            <span className="font-bold">
                              {row.aqi !== null ? Math.round(row.aqi) : "—"}
                            </span>
                          </p>
                          <p>
                            PM₂.₅:{" "}
                            <span className="font-bold">
                              {row.pm2_5 !== null ? `${row.pm2_5} μg/m³` : "—"}
                            </span>
                          </p>
                          <p>
                            PM₁₀:{" "}
                            <span>{row.pm10 !== null ? `${row.pm10} μg/m³` : "—"}</span>
                          </p>
                          <p>
                            NO₂:{" "}
                            <span>{row.no2 !== null ? `${row.no2} μg/m³` : "—"}</span>
                          </p>
                        </div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={metric}
                  stroke="#0891B2"
                  strokeWidth={2.5}
                  fill="url(#airAwareCyanFill)"
                  connectNulls={false}
                  activeDot={{ r: 5, fill: "#071426", stroke: "#22D3EE", strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 5-day overview */}
      {summary && summary.dailyOverview.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-cyan-700" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-900">
              {summary.dailyOverview.length}-Day Daily Outlook ({scaleMeta.name})
            </h3>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {summary.dailyOverview.map((day, index) => {
              const minVal = scale === "us_aqi" ? day.usAqiMin : day.europeanAqiMin;
              const maxVal = scale === "us_aqi" ? day.usAqiMax : day.europeanAqiMax;
              const avgVal = scale === "us_aqi" ? day.usAqiAvg : day.europeanAqiAvg;
              const badgeCls = getLightSurfaceBadgeClasses(maxVal, scale);
              const bandLabel = classifyAqi(maxVal, scale)?.shortLabel ?? "N/A";

              return (
                <div
                  key={day.date}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      {index === 0 ? `Today · ${day.label}` : day.label}
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between">
                    <div>
                      <span className="block text-[11px] text-slate-500">
                        Peak / Avg
                      </span>
                      <span className="font-mono text-lg font-bold text-slate-950">
                        {maxVal !== null ? Math.round(maxVal) : "—"}
                      </span>
                      <span className="ml-1 font-mono text-xs text-slate-500">
                        / {avgVal !== null ? Math.round(avgVal) : "—"}
                      </span>
                    </div>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badgeCls}`}
                    >
                      {bandLabel}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                    <span>
                      Range:{" "}
                      {minVal !== null && maxVal !== null
                        ? `${Math.round(minVal)}–${Math.round(maxVal)}`
                        : "—"}
                    </span>
                    <span>
                      Peak PM₂.₅:{" "}
                      {day.pm25Max !== null ? `${day.pm25Max}` : "—"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
