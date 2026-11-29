"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RefreshCw, WifiOff, Wind } from "lucide-react";
import { SCALE_METADATA } from "@/lib/aqi";
import { NAV_ITEMS } from "@/lib/navigation";
import { useAirAware } from "./AirAwareProvider";
import { AppSidebar } from "./AppSidebar";
import { GeminiAssistant } from "./GeminiAssistant";
import { LocationPicker } from "./LocationPicker";
import { MobileBottomNav } from "./MobileBottomNav";

/**
 * Persistent application shell combining the desktop sidebar, top toolbar,
 * mobile bottom navigation, and floating AI assistant widget.
 */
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

      <AppSidebar
        pathname={pathname}
        onOpenAssistant={() => setAssistantOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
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

        <main
          id="main-content"
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 pb-24 sm:px-6 sm:py-6 md:pb-8"
        >
          {children}
        </main>
      </div>

      <MobileBottomNav pathname={pathname} />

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
