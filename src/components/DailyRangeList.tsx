"use client";

import { classifyAqi, getLightSurfaceBadgeClasses, SCALE_METADATA } from "@/lib/aqi";
import type { AqiScale, DailyOverviewPoint } from "@/lib/types";

/**
 * Compact 5-day AQI min-max range rows and peak PM2.5 summary.
 */
export function DailyRangeList({
  dailyOverview,
  scale,
}: {
  dailyOverview: DailyOverviewPoint[];
  scale: AqiScale;
}) {
  if (dailyOverview.length === 0) return null;

  const scaleMeta = SCALE_METADATA[scale];
  const allPeaks = dailyOverview
    .map((d) => (scale === "us_aqi" ? d.usAqiMax : d.europeanAqiMax))
    .filter((v): v is number => v !== null);
  const scaleCeiling = Math.max(
    scale === "us_aqi" ? 150 : 80,
    ...(allPeaks.length ? allPeaks : [0])
  );

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {dailyOverview.length}-Day Daily Range ({scaleMeta.name})
        </h3>
        <span className="text-[11px] text-slate-400">
          Min – Max · Peak PM₂.₅
        </span>
      </div>

      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80">
        {dailyOverview.map((day, index) => {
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
  );
}
