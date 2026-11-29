"use client";

import { AirVent, Flame, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { generateIndoorCoachAdvice } from "@/lib/indoor-coach";
import { useLocalStorageState } from "@/lib/use-local-storage";
import type {
  AirQualitySummary,
  AqiScale,
  IndoorCoachContext,
} from "@/lib/types";

interface IndoorAirCoachProps {
  summary: AirQualitySummary | null;
  scale: AqiScale;
}

const STORAGE_KEY = "airaware_indoor_context_v1";

const DEFAULT_CONTEXT: IndoorCoachContext = {
  cookingSource: "gas",
  heatingSource: "gas-furnace",
  hasAirPurifier: false,
  sensitiveGroupPresent: true,
  homeVentilation: "natural-windows",
};

function isValidIndoorContext(val: unknown): val is IndoorCoachContext {
  if (!val || typeof val !== "object") return false;
  const obj = val as Record<string, unknown>;
  return (
    typeof obj.cookingSource === "string" &&
    typeof obj.heatingSource === "string" &&
    typeof obj.homeVentilation === "string" &&
    typeof obj.hasAirPurifier === "boolean" &&
    typeof obj.sensitiveGroupPresent === "boolean"
  );
}

export function IndoorAirCoach({ summary, scale }: IndoorAirCoachProps) {
  const [context, setContext] = useLocalStorageState<IndoorCoachContext>(
    STORAGE_KEY,
    DEFAULT_CONTEXT,
    isValidIndoorContext
  );

  const updateContext = (patch: Partial<IndoorCoachContext>) => {
    setContext((prev) => ({ ...prev, ...patch }));
  };

  const adviceCards = summary
    ? generateIndoorCoachAdvice(summary, scale, context)
    : [];

  return (
    <section
      id="indoor-coach"
      aria-labelledby="indoor-coach-heading"
      className="space-y-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-6"
    >
      <div>
        <h2
          id="indoor-coach-heading"
          className="text-base font-bold tracking-tight text-slate-900"
        >
          Indoor Air Coach
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Tailor ventilation timing, filtration, dust control, and cooking-smoke guidance to your home.
        </p>
      </div>

      {/* Segmented Pill Controls + Toggles */}
      <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <span className="block text-[11px] font-semibold text-slate-600">
              Cooking Fuel
            </span>
            <div
              role="group"
              aria-label="Cooking fuel"
              className="mt-1.5 grid grid-cols-3 rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px]"
            >
              {(
                [
                  { id: "gas", label: "Gas" },
                  { id: "electric-induction", label: "Electric" },
                  { id: "solid-fuel", label: "Solid" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={context.cookingSource === opt.id}
                  onClick={() => updateContext({ cookingSource: opt.id })}
                  className={`rounded-md py-1 font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                    context.cookingSource === opt.id
                      ? "bg-white text-slate-950 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-semibold text-slate-600">
              Home Heating
            </span>
            <div
              role="group"
              aria-label="Home heating"
              className="mt-1.5 grid grid-cols-3 rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px]"
            >
              {(
                [
                  { id: "gas-furnace", label: "Gas" },
                  { id: "clean-electric", label: "Electric" },
                  { id: "wood-coal-stove", label: "Wood/Coal" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={context.heatingSource === opt.id}
                  onClick={() => updateContext({ heatingSource: opt.id })}
                  className={`rounded-md py-1 font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                    context.heatingSource === opt.id
                      ? "bg-white text-slate-950 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-[11px] font-semibold text-slate-600">
              Ventilation
            </span>
            <div
              role="group"
              aria-label="Ventilation type"
              className="mt-1.5 grid grid-cols-2 rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px]"
            >
              {(
                [
                  { id: "natural-windows", label: "Windows" },
                  { id: "mechanical-hvac", label: "HVAC" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={context.homeVentilation === opt.id}
                  onClick={() => updateContext({ homeVentilation: opt.id })}
                  className={`rounded-md py-1 font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                    context.homeVentilation === opt.id
                      ? "bg-white text-slate-950 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 border-t border-slate-200/80 pt-3">
          <button
            type="button"
            role="switch"
            aria-checked={context.hasAirPurifier}
            onClick={() =>
              updateContext({ hasAirPurifier: !context.hasAirPurifier })
            }
            className="inline-flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:border-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
          >
            <span
              className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                context.hasAirPurifier ? "bg-cyan-600" : "bg-slate-300"
              }`}
            >
              <span
                className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                  context.hasAirPurifier ? "translate-x-3.5" : "translate-x-0.5"
                }`}
              />
            </span>
            <span>HEPA purifier available</span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={context.sensitiveGroupPresent}
            onClick={() =>
              updateContext({
                sensitiveGroupPresent: !context.sensitiveGroupPresent,
              })
            }
            className="inline-flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:border-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
          >
            <span
              className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                context.sensitiveGroupPresent ? "bg-cyan-600" : "bg-slate-300"
              }`}
            >
              <span
                className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                  context.sensitiveGroupPresent
                    ? "translate-x-3.5"
                    : "translate-x-0.5"
                }`}
              />
            </span>
            <span>Children, older adults, or asthma in home</span>
          </button>
        </div>
      </div>

      {/* Advice cards */}
      {adviceCards.length === 0 ? (
        <p className="text-xs text-slate-500">
          Indoor guidance will appear once forecast data loads.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {adviceCards.map((card) => {
            const dotColor =
              card.priority === "high"
                ? "bg-amber-500"
                : card.priority === "medium"
                  ? "bg-cyan-600"
                  : "bg-slate-400";

            const CategoryIcon =
              card.category === "Ventilation"
                ? AirVent
                : card.category === "Filtration"
                  ? ShieldCheck
                  : card.category === "Cooking Smoke"
                    ? Flame
                    : SlidersHorizontal;

            return (
              <article
                key={card.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                      <CategoryIcon
                        className="h-3.5 w-3.5 text-cyan-700"
                        aria-hidden="true"
                      />
                      {card.category}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500 capitalize">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${dotColor}`}
                        aria-hidden="true"
                      />
                      {card.priority === "high" ? "High priority" : card.priority}
                    </span>
                  </div>

                  <h3 className="mt-2 text-sm font-bold text-slate-900">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                    {card.action}
                  </p>
                </div>

                <p className="mt-3 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                  {card.rationale}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
