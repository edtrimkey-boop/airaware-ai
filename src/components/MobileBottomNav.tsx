"use client";

import Link from "next/link";
import { NAV_ITEMS } from "@/lib/navigation";

/**
 * Fixed mobile bottom tab bar matching native app navigation patterns.
 */
export function MobileBottomNav({ pathname }: { pathname: string }) {
  return (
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
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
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
  );
}
