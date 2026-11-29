"use client";

import Link from "next/link";
import { ArrowRight, CalendarClock, Footprints, Home } from "lucide-react";
import { useAirAware } from "@/components/AirAwareProvider";
import { CurrentAqiHero } from "@/components/CurrentAqiHero";
import { PollutantGrid } from "@/components/PollutantGrid";

const QUICK_ROUTES = [
  {
    href: "/forecast",
    title: "24h & 5-Day Forecast",
    subtitle: "Hourly curve & daily range",
    icon: CalendarClock,
  },
  {
    href: "/planner",
    title: "Daily Action Planner",
    subtitle: "Best outdoor windows & transit",
    icon: Footprints,
  },
  {
    href: "/indoor",
    title: "Indoor Air Coach",
    subtitle: "Ventilation, HEPA & smoke control",
    icon: Home,
  },
] as const;

export default function OverviewPage() {
  const { location, summary, scale, isLoading, error, refresh } = useAirAware();

  return (
    <div className="space-y-6">
      <CurrentAqiHero
        location={location}
        summary={summary}
        scale={scale}
        isLoading={isLoading}
        error={error}
        onRetry={refresh}
      />

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-8">
          <PollutantGrid summary={summary} isLoading={isLoading} />
        </div>

        <div className="space-y-3 lg:col-span-4">
          {QUICK_ROUTES.map(({ href, title, subtitle, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-cyan-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-cyan-700">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{title}</h2>
                  <p className="text-xs text-slate-500">{subtitle}</p>
                </div>
              </div>
              <ArrowRight
                className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-700"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
