"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  CalendarClock,
  Footprints,
  Home,
  LayoutDashboard,
  MessageSquare,
  RefreshCw,
  WifiOff,
  Wind,
} from "lucide-react";
import { SCALE_METADATA } from "@/lib/aqi";
import { useAirAware } from "./AirAwareProvider";
import { GeminiAssistant } from "./GeminiAssistant";
import { LocationPicker } from "./LocationPicker";

interface NavItem {
  href: string;
  label: string;
  mobileLabel: string;
  title: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: readonly NavItem[] = [
  {
    href: "/",
    label: "Overview",
    mobileLabel: "Home",
    title: "Air Quality Overview",
    icon: LayoutDashboard,
  },
  {
    href: "/forecast",
    label: "Forecast",
    mobileLabel: "Forecast",
    title: "24-Hour & 5-Day Forecast",
    icon: CalendarClock,
  },
  {
    href: "/planner",
    label: "Action Plan",
    mobileLabel: "Planner",
    title: "Daily Air Action Planner",
    icon: Footprints,
  },
  {
    href: "/indoor",
    label: "Indoor Coach",
    mobileLabel: "Indoor",
    title: "Indoor Air Coach",
    icon: Home,
  },
  {
    href: "/impact",
    label: "Science & Impact",
    mobileLabel: "Impact",
    title: "Winter Smog & Community Impact",
    icon: BookOpen,
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const {
    location,
    scale,
    summary,
    isLoading,
    isOffline,
    assistantOpen,
    setAssistantOpen,
    selectLocation,
    setScale,
    refresh,
  } = useAirAware();

  const currentNav =
    NAV_ITEMS.find((item) => item.href === pathname) ?? NAV_ITEMS[0];

  return (
    <div className="flex min-h-screen bg-[#F6F8FB] text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-cyan-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-950"
      >
        Skip to main content
      </a>

      {/* Desktop Left App Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-slate-800 bg-[#071426] text-white md:flex md:sticky md:top-0 md:h-screen">
        <div>
          {/* Brand */}
          <div className="flex h-14 items-center gap-2.5 border-b border-slate-800/90 px-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500 text-slate-950">
              <Wind className="h-4 w-4 stroke-[2.25]" aria-hidden="true" />
            </span>
            <div>
              <span className="block text-sm font-bold tracking-tight text-white">
                AirAware
              </span>
              <span className="block text-[10px] font-medium text-slate-400">
                Breathe smarter. Live better.
              </span>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="App navigation" className="space-y-1 p-3">
            <span className="mb-2 block px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Workspace
            </span>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    active
                      ? "bg-white/10 text-white"
                      : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-200"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-cyan-400" : "text-slate-500"
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer: Quick AI Trigger & Open-Meteo Attribution */}
        <div className="space-y-3 border-t border-slate-800/90 p-3">
          <button
            type="button"
            onClick={() => setAssistantOpen(true)}
            className="flex w-full items-center justify-between rounded-lg border border-slate-700/80 bg-[#0B1E36] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-500/60 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <span className="flex items-center gap-2">
              <MessageSquare
                className="h-3.5 w-3.5 text-cyan-400"
                aria-hidden="true"
              />
              AI Assistant
            </span>
            <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-300">
              Live
            </span>
          </button>

          <div className="px-1 text-[10px] leading-relaxed text-slate-400">
            <p>
              Data:{" "}
              <a
                href="https://open-meteo.com/en/docs/air-quality-api"
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-300 underline decoration-slate-600 hover:text-cyan-300"
              >
                Open-Meteo
              </a>{" "}
              &amp; CAMS (CC BY 4.0)
            </p>
            <p className="mt-0.5 text-slate-500">
              Modeled regional forecast; informational only.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top App Toolbar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-slate-200/85 bg-white/95 px-3 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              aria-label="AirAware Home"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#071426] text-cyan-400 md:hidden"
            >
              <Wind className="h-4 w-4" aria-hidden="true" />
            </Link>
            <h1 className="hidden truncate text-sm font-bold text-slate-900 md:block">
              {currentNav.title}
            </h1>
            {isOffline && (
              <span
                role="status"
                className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900"
              >
                <WifiOff className="h-3 w-3" aria-hidden="true" />
                Offline
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <LocationPicker
              location={location}
              onSelectLocation={selectLocation}
            />

            {/* Scale Switcher */}
            <div
              role="group"
              aria-label="Select AQI scale"
              className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5"
            >
              {(["us_aqi", "european_aqi"] as const).map((option) => {
                const active = scale === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={active}
                    title={SCALE_METADATA[option].description}
                    onClick={() => setScale(option)}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                      active
                        ? "bg-white text-slate-950 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {option === "us_aqi" ? "US" : "EU"}
                    <span className="hidden sm:inline"> AQI</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={refresh}
              disabled={isLoading}
              aria-label="Refresh forecast"
              title="Refresh forecast"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isLoading ? "animate-spin text-cyan-600" : ""}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </header>

        {/* Active Page Content */}
        <main
          id="main-content"
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-24 sm:px-6 sm:py-6 md:pb-8"
        >
          {children}
        </main>
      </div>

      {/* Mobile Native Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid h-16 grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition ${
                active ? "text-cyan-700" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon
                className={`h-4 w-4 ${active ? "text-cyan-600" : "text-slate-400"}`}
                aria-hidden="true"
              />
              <span>{item.mobileLabel}</span>
            </Link>
          );
        })}
      </nav>

      {/* Persistent Floating AI Widget */}
      <GeminiAssistant
        key={`${location.name}-${location.latitude.toFixed(2)}-${location.longitude.toFixed(2)}`}
        location={location}
        summary={summary}
        scale={scale}
        isOpen={assistantOpen}
        onOpenChange={setAssistantOpen}
      />
    </div>
  );
}
