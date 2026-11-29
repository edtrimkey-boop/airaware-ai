"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

/**
 * Route-level error boundary ensuring graceful recovery on unexpected client errors.
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("AirAware route error:", error);
  }, [error]);

  return (
    <section
      role="alert"
      className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-white p-6 shadow-xs"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
          aria-hidden="true"
        />
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Something went wrong loading this view
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            An unexpected rendering error occurred. Your saved location and scale settings are preserved.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#071426] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-cyan-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Reload view
          </button>
        </div>
      </div>
    </section>
  );
}
