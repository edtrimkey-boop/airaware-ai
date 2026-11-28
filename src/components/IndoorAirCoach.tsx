"use client";

import { useState } from "react";
import { AirVent, Flame, Home, ShieldCheck, Sparkles } from "lucide-react";
import { generateIndoorCoachAdvice } from "@/lib/indoor-coach";
import type {
  AirQualitySummary,
  AqiScale,
  IndoorCoachContext,
} from "@/lib/types";

interface IndoorAirCoachProps {
  summary: AirQualitySummary | null;
  scale: AqiScale;
}

export function IndoorAirCoach({ summary, scale }: IndoorAirCoachProps) {
  const [context, setContext] = useState<IndoorCoachContext>({
    cookingSource: "gas",
    heatingSource: "gas-furnace",
    hasAirPurifier: false,
    sensitiveGroupPresent: true,
    homeVentilation: "natural-windows",
  });

  const adviceCards = summary
    ? generateIndoorCoachAdvice(summary, scale, context)
    : [];

  return (
    <section
      id="indoor-coach"
      aria-labelledby="indoor-coach-heading"
      className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-700">
          <Home className="h-4 w-4" aria-hidden="true" />
          <span>Indoor Air Coach</span>
        </div>
        <h2
          id="indoor-coach-heading"
          className="mt-1 text-xl font-bold tracking-tight text-slate-900"
        >
          Protect Indoor Air During Winter Smog
        </h2>
        <p className="text-sm text-slate-600">
          Tailor ventilation timing, filtration, dust control, and cooking-smoke steps to your household setup and current outdoor forecast.
        </p>
      </div>

      {/* Household context selectors */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label
            htmlFor="coach-cooking"
            className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600"
          >
            Cooking Fuel
          </label>
          <select
            id="coach-cooking"
            value={context.cookingSource}
            onChange={(e) =>
              setContext((prev) => ({
                ...prev,
                cookingSource: e.target.value as IndoorCoachContext["cookingSource"],
              }))
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
          >
            <option value="gas">Gas stove</option>
            <option value="electric-induction">Electric / Induction</option>
            <option value="solid-fuel">Wood / Charcoal / Biomass</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="coach-heating"
            className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600"
          >
            Home Heating
          </label>
          <select
            id="coach-heating"
            value={context.heatingSource}
            onChange={(e) =>
              setContext((prev) => ({
                ...prev,
                heatingSource: e.target.value as IndoorCoachContext["heatingSource"],
              }))
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
          >
            <option value="gas-furnace">Gas furnace / boiler</option>
            <option value="clean-electric">Electric / Heat pump</option>
            <option value="wood-coal-stove">Wood / Coal stove</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="coach-ventilation"
            className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600"
          >
            Ventilation
          </label>
          <select
            id="coach-ventilation"
            value={context.homeVentilation}
            onChange={(e) =>
              setContext((prev) => ({
                ...prev,
                homeVentilation: e.target.value as IndoorCoachContext["homeVentilation"],
              }))
            }
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
          >
            <option value="natural-windows">Windows / Natural</option>
            <option value="mechanical-hvac">Central HVAC / Mechanical</option>
          </select>
        </div>

        <div className="flex items-end">
          <label className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800">
            <span>HEPA purifier</span>
            <input
              type="checkbox"
              checked={context.hasAirPurifier}
              onChange={(e) =>
                setContext((prev) => ({
                  ...prev,
                  hasAirPurifier: e.target.checked,
                }))
              }
              className="h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
            />
          </label>
        </div>

        <div className="flex items-end">
          <label className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800">
            <span>Kids / Elders / Asthma</span>
            <input
              type="checkbox"
              checked={context.sensitiveGroupPresent}
              onChange={(e) =>
                setContext((prev) => ({
                  ...prev,
                  sensitiveGroupPresent: e.target.checked,
                }))
              }
              className="h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
            />
          </label>
        </div>
      </div>

      {/* Advice cards */}
      {adviceCards.length === 0 ? (
        <p className="text-sm text-slate-500">
          Indoor coaching recommendations will appear once forecast data loads.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {adviceCards.map((card) => {
            const priorityStyle =
              card.priority === "high"
                ? "bg-amber-50 text-amber-800 border-amber-200"
                : card.priority === "medium"
                  ? "bg-cyan-50 text-cyan-800 border-cyan-200"
                  : "bg-slate-100 text-slate-700 border-slate-200";

            const CategoryIcon =
              card.category === "Ventilation"
                ? AirVent
                : card.category === "Filtration"
                  ? ShieldCheck
                  : card.category === "Cooking Smoke"
                    ? Flame
                    : Sparkles;

            return (
              <article
                key={card.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-800">
                      <CategoryIcon className="h-4 w-4" aria-hidden="true" />
                      {card.category}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${priorityStyle}`}
                    >
                      {card.priority === "high" ? "High priority" : card.priority}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-900">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">
                    {card.action}
                  </p>
                </div>

                <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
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
