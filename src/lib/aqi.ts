import type { AqiScale } from "./types";
import {
  EUROPEAN_AQI_BANDS,
  POLLUTANT_DEFINITIONS,
  SCALE_METADATA,
  US_AQI_BANDS,
  type AqiBand,
  type PollutantDefinition,
} from "./aqi-scales";

export {
  EUROPEAN_AQI_BANDS,
  POLLUTANT_DEFINITIONS,
  SCALE_METADATA,
  US_AQI_BANDS,
  type AqiBand,
  type PollutantDefinition,
};

const LIGHT_BAND_CLASSES_US = [
  "bg-emerald-50 text-emerald-800 border-emerald-200",
  "bg-amber-50 text-amber-800 border-amber-200",
  "bg-orange-50 text-orange-800 border-orange-200",
  "bg-rose-50 text-rose-800 border-rose-200",
  "bg-purple-50 text-purple-800 border-purple-200",
  "bg-red-50 text-red-900 border-red-200",
] as const;

const LIGHT_BAND_CLASSES_EU = [
  "bg-emerald-50 text-emerald-800 border-emerald-200",
  "bg-teal-50 text-teal-800 border-teal-200",
  "bg-amber-50 text-amber-800 border-amber-200",
  "bg-orange-50 text-orange-800 border-orange-200",
  "bg-rose-50 text-rose-800 border-rose-200",
  "bg-red-50 text-red-900 border-red-200",
] as const;

/**
 * Classifies a numeric AQI reading strictly within the requested scale.
 */
export function classifyAqi(
  value: number | null | undefined,
  scale: AqiScale
): AqiBand | null {
  if (value === null || value === undefined || !Number.isFinite(value) || value < 0) {
    return null;
  }
  const rounded = Math.round(value);
  const bands = getBandsForScale(scale);
  return bands.find((b) => rounded >= b.min && rounded <= b.max) ?? bands[bands.length - 1];
}

/**
 * Returns the ordered band definitions for US AQI or European AQI.
 */
export function getBandsForScale(scale: AqiScale): readonly AqiBand[] {
  return scale === "us_aqi" ? US_AQI_BANDS : EUROPEAN_AQI_BANDS;
}

/**
 * Returns Tailwind badge classes suitable for light card surfaces.
 */
export function getLightSurfaceBadgeClasses(
  value: number | null | undefined,
  scale: AqiScale
): string {
  const band = classifyAqi(value, scale);
  if (!band) {
    return "bg-slate-100 text-slate-600 border-slate-200";
  }
  const idx = getBandsForScale(scale).indexOf(band);
  const palette =
    scale === "european_aqi" ? LIGHT_BAND_CLASSES_EU : LIGHT_BAND_CLASSES_US;
  return palette[idx] ?? palette[palette.length - 1];
}
