"use client";

import Link from "next/link";
import { MessageSquare, Wind } from "lucide-react";
import { NAV_ITEMS } from "@/lib/navigation";

/**
 * Fixed desktop midnight-navy sidebar with route links, AI trigger, and Open-Meteo attribution.
 */
export function AppSidebar({
  pathname,
  onOpenAssistant,
}: {
  pathname: string;
  onOpenAssistant: () => void;
}) {
  return (
    <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-slate-800 bg-[#071426] text-white md:sticky md:top-0 md:flex md:h-screen">
      <div>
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

      <div className="space-y-3 border-t border-slate-800/90 p-3">
        <button
          type="button"
          onClick={onOpenAssistant}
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
  );
}
