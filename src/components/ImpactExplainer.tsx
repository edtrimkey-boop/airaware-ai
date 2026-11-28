"use client";

import { BookOpen, Layers, Users } from "lucide-react";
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
      className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-700">
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>Explain the Impact</span>
        </div>
        <h2
          id="impact-heading"
          className="mt-1 text-xl font-bold tracking-tight text-slate-900"
        >
          Why Winter Smog Traps Pollutants &amp; How Communities Help
        </h2>
        <p className="text-sm text-slate-600">
          Clear science behind cold-weather inversions, what each pollutant means, and practical collective actions.
        </p>
      </div>

      {/* Inversion + Scale explanation */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Layers className="h-4 w-4 text-cyan-700" aria-hidden="true" />
            <h3>The Winter Temperature Inversion Trap</h3>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-700">
            On clear, calm winter nights, cold dense air settles near the ground beneath a warmer layer of air above. That warm lid acts like a ceiling—preventing traffic exhaust, residential heating smoke, and industrial emissions from rising and dispersing until daytime sunlight or wind breaks the inversion.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-5">
          <h3 className="text-sm font-bold text-slate-900">
            Active Scale Reference: {scaleMeta.name} ({scaleMeta.rangeLabel})
          </h3>
          <p className="mt-1 text-xs text-slate-600">{scaleMeta.description}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {bands.map((b) => (
              <span
                key={b.label}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: b.accentHex }}
                  aria-hidden="true"
                />
                {b.shortLabel}: {b.min}
                {b.max === Infinity ? "+" : `–${b.max}`}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Pollutant plain-language cards */}
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {EXPLAINER_KEYS.map((key) => {
          const def = POLLUTANT_DEFINITIONS[key];
          return (
            <div
              key={key}
              className="rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-cyan-800">
                  {def.formula}
                </span>
                <span className="text-[11px] text-slate-500">{def.guidelineLabel}</span>
              </div>
              <h3 className="mt-1.5 text-sm font-bold text-slate-900">{def.name}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {def.winterRole}
              </p>
              <p className="mt-2 text-[11px] text-slate-500">
                <strong className="text-slate-700">Common sources:</strong>{" "}
                {def.sources}
              </p>
            </div>
          );
        })}

        {/* Community action card */}
        <div className="rounded-2xl border border-cyan-200 bg-cyan-50/50 p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-900">
            <Users className="h-4 w-4 text-cyan-700" aria-hidden="true" />
            <span>Community-Level Actions</span>
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-700">
            <li>• Support school no-idling zones and staggered bus/carpool drop-offs.</li>
            <li>• Share clean-air community rooms (libraries/clinics with HEPA) during severe smog weeks.</li>
            <li>• Advocate for clean electric heating, paved/damp-swept roads, and zero open waste burning.</li>
          </ul>
        </div>
      </div>
    </section>
  );
}
