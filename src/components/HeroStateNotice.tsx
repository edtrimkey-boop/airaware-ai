"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";

/**
 * Loading skeleton for the CurrentAqiHero telemetry card.
 */
export function HeroLoadingSkeleton() {
  return (
    <section
      aria-label="Loading air quality overview"
      className="rounded-2xl border border-slate-800 bg-[#071426] p-6 text-white sm:p-8"
    >
      <div className="animate-pulse space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-5 w-52 rounded bg-slate-800" />
          <div className="h-5 w-36 rounded bg-slate-800" />
        </div>
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="h-40 rounded-xl bg-slate-800/70 lg:col-span-5" />
          <div className="h-40 rounded-xl bg-slate-800/70 lg:col-span-7" />
        </div>
      </div>
    </section>
  );
}

/**
 * Full-panel error state shown when initial forecast loading fails.
 */
export function HeroErrorState({
  locationName,
  error,
  onRetry,
}: {
  locationName: string;
  error: string;
  onRetry: () => void;
}) {
  return (
    <section
      role="alert"
      aria-label="Air quality error state"
      className="rounded-2xl border border-rose-500/40 bg-[#071426] p-6 text-white sm:p-8"
    >
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-rose-400"
            aria-hidden="true"
          />
          <div>
            <h1 className="text-base font-semibold text-white">
              Unable to load forecast for {locationName}
            </h1>
            <p className="mt-1 text-sm text-slate-300">{error}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Try again
        </button>
      </div>
    </section>
  );
}
