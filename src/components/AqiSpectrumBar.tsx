"use client";

import type { AqiBand } from "@/lib/aqi";
import type { AqiScale } from "@/lib/types";

function getSpectrumPositionPct(value: number | null, scale: AqiScale): number {
  if (value === null || !Number.isFinite(value) || value < 0) return 0;
  const ceiling = scale === "us_aqi" ? 350 : 120;
  return Math.min(Math.max((value / ceiling) * 100, 2), 98);
}

/**
 * Displays the 6-tier AQI spectrum bar with a marker at the current reading.
 */
export function AqiSpectrumBar({
  value,
  scale,
  bands,
}: {
  value: number | null;
  scale: AqiScale;
  bands: readonly AqiBand[];
}) {
  const markerPct = getSpectrumPositionPct(value, scale);

  return (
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
        {value !== null && (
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
  );
}
