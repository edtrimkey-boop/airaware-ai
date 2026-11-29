"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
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

  const referenceTarget =
    metric === "pm2_5"
      ? { value: 15, label: "WHO 24h (15)" }
      : scale === "us_aqi"
        ? { value: 100, label: "Moderate limit (100)" }
        : { value: 60, label: "Poor threshold (60)" };

  const allDailyPeaks = (summary?.dailyOverview ?? [])
    .map((d) => (scale === "us_aqi" ? d.usAqiMax : d.europeanAqiMax))
    .filter((v): v is number => v !== null);
  const scaleCeiling = Math.max(
    scale === "us_aqi" ? 150 : 80,
    ...(allDailyPeaks.length ? allDailyPeaks : [0])
  );

  return (
    <section
      id="forecast"
      aria-labelledby="forecast-heading"
      className="flex h-full flex-col justify-between space-y-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2
            id="forecast-heading"
            className="text-base font-bold tracking-tight text-slate-900"
          >
            24-Hour Trajectory &amp; 5-Day Outlook
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Modeled Open-Meteo CAMS hourly forecast ({summary?.timezoneAbbreviation ?? "local time"}).
          </p>
        </div>

        <div
          role="group"
          aria-label="Chart metric toggle"
          className="inline-flex self-start rounded-lg border border-slate-200 bg-slate-100/80 p-0.5"
        >
          <button
            type="button"
            aria-pressed={metric === "aqi"}
            onClick={() => setMetric("aqi")}
            className={`rounded-md px-3 py-1 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
              metric === "aqi"
                ? "bg-white text-slate-950 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {scaleMeta.name}
          </button>
          <button
            type="button"
            aria-pressed={metric === "pm2_5"}
            onClick={() => setMetric("pm2_5")}
            className={`rounded-md px-3 py-1 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
              metric === "pm2_5"
                ? "bg-white text-slate-950 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            PM₂.₅ (μg/m³)
          </button>
        </div>
      </div>

      {/* 24-hour chart */}
      <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
        <div className="mb-2 flex items-center justify-between text-[11px] text-slate-500">
          <span className="font-medium text-slate-700">
            Next 24 Hours ·{" "}
            {metric === "aqi"
              ? `${scaleMeta.name} (${scaleMeta.rangeLabel})`
              : "PM₂.₅ concentration"}
          </span>
          <span>Dashed line: {referenceTarget.label}</span>
        </div>

        {isLoading && !summary ? (
          <div className="h-56 w-full animate-pulse rounded-lg bg-slate-200/70" />
        ) : !hasChartValues ? (
          <div className="flex h-56 items-center justify-center rounded-lg border border-dashed border-slate-300 text-xs text-slate-500">
            Hourly forecast values are unavailable for this metric.
          </div>
        ) : (
          <div className="h-56 w-full" aria-label="Next 24 hours air quality chart">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="airAwareCyanFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0891B2" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0891B2" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#E2E8F0"
                  vertical={false}
                />
                <XAxis
                  dataKey="shortHour"
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  tickLine={false}
                  axisLine={{ stroke: "#CBD5E1" }}
                  interval={2}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  tickLine={false}
                  axisLine={false}
                  width={44}
                />
                <ReferenceLine
                  y={referenceTarget.value}
                  stroke="#F59E0B"
                  strokeDasharray="4 4"
                  strokeWidth={1.25}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const row = payload[0].payload as ChartRow;
                    return (
                      <div className="rounded-xl border border-slate-700 bg-[#071426] px-3 py-2 text-xs text-white shadow-lg">
                        <p className="font-semibold text-cyan-300">{row.fullHour}</p>
                        <div className="mt-1 space-y-0.5 font-mono tabular-nums">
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
                          <p className="text-slate-300">
                            PM₁₀: {row.pm10 !== null ? `${row.pm10} μg/m³` : "—"}
                          </p>
                          <p className="text-slate-300">
                            NO₂: {row.no2 !== null ? `${row.no2} μg/m³` : "—"}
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
                  strokeWidth={2}
                  fill="url(#airAwareCyanFill)"
                  connectNulls={false}
                  activeDot={{
                    r: 4.5,
                    fill: "#071426",
                    stroke: "#22D3EE",
                    strokeWidth: 2,
                  }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* 5-day compact table/strip */}
      {summary && summary.dailyOverview.length > 0 && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {summary.dailyOverview.length}-Day Daily Range ({scaleMeta.name})
            </h3>
            <span className="text-[11px] text-slate-400">Min – Max · Peak PM₂.₅</span>
          </div>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80">
            {summary.dailyOverview.map((day, index) => {
              const minVal = scale === "us_aqi" ? day.usAqiMin : day.europeanAqiMin;
              const maxVal = scale === "us_aqi" ? day.usAqiMax : day.europeanAqiMax;
              const badgeCls = getLightSurfaceBadgeClasses(maxVal, scale);
              const band = classifyAqi(maxVal, scale);

              const startPct =
                minVal !== null ? Math.min((minVal / scaleCeiling) * 100, 96) : 0;
              const endPct =
                maxVal !== null ? Math.min((maxVal / scaleCeiling) * 100, 100) : 0;
              const widthPct = Math.max(endPct - startPct, 8);

              return (
                <div
                  key={day.date}
                  className="grid grid-cols-12 items-center gap-2 px-3.5 py-2.5 text-xs"
                >
                  <div className="col-span-4 font-semibold text-slate-800 sm:col-span-3">
                    {index === 0 ? "Today" : day.label.split(",")[0]}
                    <span className="ml-1.5 hidden font-normal text-slate-400 sm:inline">
                      {day.label.split(",")[1]}
                    </span>
                  </div>

                  <div className="col-span-4 flex items-center gap-2 sm:col-span-5">
                    <span className="w-7 text-right font-mono text-[11px] text-slate-500 tabular-nums">
                      {minVal !== null ? Math.round(minVal) : "—"}
                    </span>
                    <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="absolute top-0 h-full rounded-full"
                        style={{
                          left: `${startPct}%`,
                          width: `${widthPct}%`,
                          backgroundColor: band?.accentHex ?? "#0891B2",
                        }}
                      />
                    </div>
                    <span className="w-7 font-mono text-[11px] font-bold text-slate-900 tabular-nums">
                      {maxVal !== null ? Math.round(maxVal) : "—"}
                    </span>
                  </div>

                  <div className="col-span-4 flex items-center justify-end gap-2">
                    <span className="hidden font-mono text-[11px] text-slate-500 tabular-nums sm:inline">
                      {day.pm25Max !== null ? `${day.pm25Max} μg/m³` : "—"}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeCls}`}
                    >
                      {band?.shortLabel ?? "N/A"}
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
