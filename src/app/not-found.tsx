import Link from "next/link";
import { ArrowLeft, Wind } from "lucide-react";

/**
 * Clean 404 screen for unknown AirAware routes.
 */
export default function NotFound() {
  return (
    <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[#071426] text-cyan-400">
        <Wind className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-lg font-bold text-slate-900">Page not found</h2>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
        The requested AirAware view does not exist. Return to the live air-quality overview.
      </p>
      <Link
        href="/"
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#071426] px-4 py-2 text-xs font-semibold text-white transition hover:bg-cyan-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Overview
      </Link>
    </section>
  );
}
