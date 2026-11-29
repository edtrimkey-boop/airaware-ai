"use client";

import { Layers, Users } from "lucide-react";
import { getBandsForScale, POLLUTANT_DEFINITIONS, SCALE_METADATA } from "@/lib/aqi";
import type { AqiScale, PollutantKey } from "@/lib/types";

interface ImpactExplainerProps {
  scale: AqiScale;
}

const EXPLAINER_KEYS: PollutantKey[] = [
  "pm2_5",
  "pm10",
  "nitrogen_dioxide",
  "sulphur_dioxide",
  "ozone",
  "carbon_monoxide",
];

export function ImpactExplainer({ scale }: ImpactExplainerProps) {
  const scaleMeta = SCALE_METADATA[scale];
  const bands = getBandsForScale(scale);

  return (
    <section
      id="impact"
      aria-labelledby="impact-heading"
      className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h2
            id="impact-heading"
            className="text-base font-bold tracking-tight text-slate-900"
          >
            Understanding Winter Smog &amp; Community Impact
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Why cold weather concentrates pollutants near ground level and how shared habits help.
          </p>
        </div>
        <span className="text-[11px] font-medium text-slate-400">
          {scaleMeta.authority}
        </span>
      </div>

      {/* Inversion + Scale + Community Actions */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
            <Layers className="h-3.5 w-3.5 text-cyan-700" aria-hidden="true" />
            <h3>Winter Temperature Inversion</h3>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-700">
            On calm winter nights, cold dense air settles beneath a warmer layer aloft. That warm lid traps traffic exhaust, wood/coal heating smoke, and dust at breathing height until midday sun or wind breaks the layer.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
          <h3 className="text-xs font-bold text-slate-900">
            Active Scale: {scaleMeta.name} ({scaleMeta.rangeLabel})
          </h3>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
            {scaleMeta.description}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {bands.map((b) => (
              <span
                key={b.label}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-800 tabular-nums"
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: b.accentHex }}
                  aria-hidden="true"
                />
                {b.shortLabel} {b.min}
                {b.max === Infinity ? "+" : `–${b.max}`}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-cyan-200/80 bg-cyan-50/40 p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-950">
            <Users className="h-3.5 w-3.5 text-cyan-700" aria-hidden="true" />
            <h3>Community-Level Actions</h3>
          </div>
          <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
            <li>• Establish no-idling drop-off zones outside schools and clinics.</li>
            <li>• Open HEPA-filtered community clean-air rooms during severe episodes.</li>
            <li>• Replace open leaf/waste burning and wet-sweep dusty road corridors.</li>
          </ul>
        </div>
      </div>

      {/* Pollutant reference strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {EXPLAINER_KEYS.map((key) => {
          const def = POLLUTANT_DEFINITIONS[key];
          return (
            <div
              key={key}
              className="rounded-xl border border-slate-200/80 bg-white p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-slate-900">
                  {def.formula} · {def.name}
                </span>
              </div>
              <p className="mt-1 text-[11px] font-medium text-cyan-800">
                {def.guidelineLabel}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {def.winterRole}
              </p>
              <p className="mt-1.5 text-[11px] text-slate-500">
                <strong className="font-semibold text-slate-700">Sources:</strong>{" "}
                {def.sources}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
