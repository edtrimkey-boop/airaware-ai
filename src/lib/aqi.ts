import type { AqiScale, PollutantKey } from "./types";

export interface AqiBand {
  label: string;
  shortLabel: string;
  min: number;
  max: number; // Inclusive upper bound, Infinity for top band
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  accentHex: string;
  healthGuidance: string;
  sensitiveGuidance: string;
  outdoorAdvice: string;
}

export const US_AQI_BANDS: readonly AqiBand[] = [
  {
    label: "Good",
    shortLabel: "Good",
    min: 0,
    max: 50,
    badgeBg: "bg-emerald-500/15",
    badgeText: "text-emerald-300",
    badgeBorder: "border-emerald-400/35",
    accentHex: "#10B981",
    healthGuidance: "Air quality poses little or no risk for most people.",
    sensitiveGuidance: "Normal outdoor activity is generally fine.",
    outdoorAdvice: "Great conditions for walking, cycling, and outdoor play.",
  },
  {
    label: "Moderate",
    shortLabel: "Moderate",
    min: 51,
    max: 100,
    badgeBg: "bg-amber-400/15",
    badgeText: "text-amber-200",
    badgeBorder: "border-amber-300/35",
    accentHex: "#F59E0B",
    healthGuidance:
      "Acceptable overall, though unusually sensitive individuals may notice mild symptoms.",
    sensitiveGuidance:
      "People with asthma, heart disease, children, and older adults should monitor symptoms during prolonged exertion.",
    outdoorAdvice:
      "Good for everyday errands; schedule vigorous exercise in the cleanest hours.",
  },
  {
    label: "Unhealthy for Sensitive Groups",
    shortLabel: "Sensitive Groups",
    min: 101,
    max: 150,
    badgeBg: "bg-orange-500/20",
    badgeText: "text-orange-200",
    badgeBorder: "border-orange-400/40",
    accentHex: "#F97316",
    healthGuidance:
      "Sensitive groups may experience respiratory irritation; general public is less likely to be affected.",
    sensitiveGuidance:
      "Children, older adults, pregnant people, and those with lung or heart conditions should shorten outdoor exertion.",
    outdoorAdvice:
      "Shift outdoor exercise to lower-AQI windows or move workouts indoors.",
  },
  {
    label: "Unhealthy",
    shortLabel: "Unhealthy",
    min: 151,
    max: 200,
    badgeBg: "bg-rose-500/20",
    badgeText: "text-rose-200",
    badgeBorder: "border-rose-400/40",
    accentHex: "#F43F5E",
    healthGuidance:
      "Everyone may begin to experience breathing discomfort; sensitive groups face more serious effects.",
    sensitiveGuidance:
      "Avoid prolonged or heavy outdoor exertion; keep rescue inhalers accessible if prescribed.",
    outdoorAdvice:
      "Limit non-essential outdoor activity and wear a well-fitting N95/FFP2 respirator in heavy traffic or haze.",
  },
  {
    label: "Very Unhealthy",
    shortLabel: "Very Unhealthy",
    min: 201,
    max: 300,
    badgeBg: "bg-purple-500/20",
    badgeText: "text-purple-200",
    badgeBorder: "border-purple-400/40",
    accentHex: "#A855F7",
    healthGuidance:
      "Health alert: risk of respiratory and cardiovascular strain increases across the general population.",
    sensitiveGuidance:
      "Remain indoors with filtered air and avoid all outdoor physical exertion.",
    outdoorAdvice:
      "Move activities indoors, close exterior gaps, and run HEPA filtration.",
  },
  {
    label: "Hazardous",
    shortLabel: "Hazardous",
    min: 301,
    max: Infinity,
    badgeBg: "bg-red-600/25",
    badgeText: "text-red-200",
    badgeBorder: "border-red-400/50",
    accentHex: "#DC2626",
    healthGuidance:
      "Emergency air-pollution conditions; everyone is likely to be affected.",
    sensitiveGuidance:
      "Stay indoors in a clean-air room; seek medical care promptly if experiencing chest pain or severe shortness of breath.",
    outdoorAdvice:
      "Avoid outdoor exposure; use a tight-fitting N95/KN95/FFP2 mask if travel is unavoidable.",
  },
];

/**
 * European Air Quality Index (EEA / Open-Meteo `european_aqi`) official bands:
 * 0-20 Good, 20-40 Fair, 40-60 Moderate, 60-80 Poor, 80-100 Very Poor, >100 Extremely Poor.
 */
export const EUROPEAN_AQI_BANDS: readonly AqiBand[] = [
  {
    label: "Good",
    shortLabel: "Good",
    min: 0,
    max: 20,
    badgeBg: "bg-emerald-500/15",
    badgeText: "text-emerald-300",
    badgeBorder: "border-emerald-400/35",
    accentHex: "#10B981",
    healthGuidance: "Clean air conditions with minimal expected health impact.",
    sensitiveGuidance: "Enjoy normal outdoor routines.",
    outdoorAdvice: "Ideal for walking, cycling, and outdoor family activities.",
  },
  {
    label: "Fair",
    shortLabel: "Fair",
    min: 21,
    max: 40,
    badgeBg: "bg-teal-500/15",
    badgeText: "text-teal-200",
    badgeBorder: "border-teal-400/35",
    accentHex: "#14B8A6",
    healthGuidance: "Generally favorable air quality for the general population.",
    sensitiveGuidance:
      "Very sensitive individuals may notice mild irritation near busy roads.",
    outdoorAdvice: "Good for outdoor activity; prefer low-traffic streets.",
  },
  {
    label: "Moderate",
    shortLabel: "Moderate",
    min: 41,
    max: 60,
    badgeBg: "bg-amber-400/15",
    badgeText: "text-amber-200",
    badgeBorder: "border-amber-300/35",
    accentHex: "#F59E0B",
    healthGuidance:
      "Moderate pollution levels; sensitive people may feel discomfort during exertion.",
    sensitiveGuidance:
      "Reduce prolonged intense exercise outdoors if you have asthma or cardiovascular conditions.",
    outdoorAdvice:
      "Check the 24-hour curve and pick the lowest-AQI daytime window.",
  },
  {
    label: "Poor",
    shortLabel: "Poor",
    min: 61,
    max: 80,
    badgeBg: "bg-orange-500/20",
    badgeText: "text-orange-200",
    badgeBorder: "border-orange-400/40",
    accentHex: "#F97316",
    healthGuidance:
      "Unhealthy air for sensitive groups and noticeable haze or throat irritation for others.",
    sensitiveGuidance:
      "Children, older adults, and people with respiratory illness should stay indoors when possible.",
    outdoorAdvice:
      "Keep outdoor trips brief, avoid roadside corridors, and favor clean indoor spaces.",
  },
  {
    label: "Very Poor",
    shortLabel: "Very Poor",
    min: 81,
    max: 100,
    badgeBg: "bg-rose-500/20",
    badgeText: "text-rose-200",
    badgeBorder: "border-rose-400/40",
    accentHex: "#F43F5E",
    healthGuidance:
      "High pollution levels affecting both sensitive groups and the wider public.",
    sensitiveGuidance:
      "Avoid outdoor exercise completely; keep windows closed during peak smog hours.",
    outdoorAdvice:
      "Stay indoors with air filtration running and wear an FFP2/N95 mask if commuting.",
  },
  {
    label: "Extremely Poor",
    shortLabel: "Extremely Poor",
    min: 101,
    max: Infinity,
    badgeBg: "bg-red-600/25",
    badgeText: "text-red-200",
    badgeBorder: "border-red-400/50",
    accentHex: "#DC2626",
    healthGuidance:
      "Severe pollution episode; significant risk of acute respiratory symptoms.",
    sensitiveGuidance:
      "Remain indoors in filtered air; contact healthcare services if breathing difficulties arise.",
    outdoorAdvice:
      "Postpone outdoor errands and use tight-fitting respiratory protection outdoors.",
  },
];

export const SCALE_METADATA: Record<
  AqiScale,
  {
    name: string;
    shortName: string;
    rangeLabel: string;
    authority: string;
    description: string;
  }
> = {
  us_aqi: {
    name: "US AQI",
    shortName: "US AQI (0–500)",
    rangeLabel: "0–500 US EPA Scale",
    authority: "US Environmental Protection Agency scale",
    description:
      "6-tier index (0–500) widely used globally for health alerts, strongly responsive to fine particulate matter (PM2.5).",
  },
  european_aqi: {
    name: "European AQI",
    shortName: "European AQI (0–100+)",
    rangeLabel: "0–100+ EEA Scale",
    authority: "European Environment Agency scale",
    description:
      "6-tier European index (Good 0–20 through Extremely Poor >100) reflecting worst hourly pollutant across PM2.5, PM10, NO2, O3, and SO2.",
  },
};

export function classifyAqi(
  value: number | null | undefined,
  scale: AqiScale
): AqiBand | null {
  if (value === null || value === undefined || !Number.isFinite(value) || value < 0) {
    return null;
  }
  const rounded = Math.round(value);
  const bands = scale === "us_aqi" ? US_AQI_BANDS : EUROPEAN_AQI_BANDS;
  for (const band of bands) {
    if (rounded >= band.min && rounded <= band.max) {
      return band;
    }
  }
  return bands[bands.length - 1];
}

export function getBandsForScale(scale: AqiScale): readonly AqiBand[] {
  return scale === "us_aqi" ? US_AQI_BANDS : EUROPEAN_AQI_BANDS;
}

/**
 * Light-surface badge classes for cards with crisp white backgrounds.
 */
export function getLightSurfaceBadgeClasses(
  value: number | null | undefined,
  scale: AqiScale
): string {
  const band = classifyAqi(value, scale);
  if (!band) {
    return "bg-slate-100 text-slate-600 border-slate-200";
  }
  const bands = getBandsForScale(scale);
  const idx = bands.indexOf(band);
  switch (idx) {
    case 0:
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case 1:
      return scale === "european_aqi"
        ? "bg-teal-50 text-teal-800 border-teal-200"
        : "bg-amber-50 text-amber-800 border-amber-200";
    case 2:
      return scale === "european_aqi"
        ? "bg-amber-50 text-amber-800 border-amber-200"
        : "bg-orange-50 text-orange-800 border-orange-200";
    case 3:
      return scale === "european_aqi"
        ? "bg-orange-50 text-orange-800 border-orange-200"
        : "bg-rose-50 text-rose-800 border-rose-200";
    case 4:
      return scale === "european_aqi"
        ? "bg-rose-50 text-rose-800 border-rose-200"
        : "bg-purple-50 text-purple-800 border-purple-200";
    default:
      return "bg-red-50 text-red-900 border-red-200";
  }
}

export interface PollutantDefinition {
  key: PollutantKey;
  name: string;
  formula: string;
  defaultUnit: string;
  who24hOrShortGuideline?: number;
  guidelineLabel: string;
  winterRole: string;
  sources: string;
}

export const POLLUTANT_DEFINITIONS: Record<PollutantKey, PollutantDefinition> = {
  pm2_5: {
    key: "pm2_5",
    name: "Fine Particulate Matter",
    formula: "PM₂.₅",
    defaultUnit: "μg/m³",
    who24hOrShortGuideline: 15,
    guidelineLabel: "WHO 24h guideline: 15 μg/m³",
    winterRole:
      "Primary driver of winter smog. Microscopic particles (<2.5 μm) penetrate deep into lungs and bloodstream during cold-air inversions.",
    sources: "Vehicle exhaust, wood/coal heating, crop burning, power plants, industrial combustion.",
  },
  pm10: {
    key: "pm10",
    name: "Coarse Particulate Matter",
    formula: "PM₁₀",
    defaultUnit: "μg/m³",
    who24hOrShortGuideline: 45,
    guidelineLabel: "WHO 24h guideline: 45 μg/m³",
    winterRole:
      "Inhalable dust and soot that irritate airways, eyes, and sinuses—often spiked near dry roads and construction corridors.",
    sources: "Road dust resuspension, construction, brake/tire wear, biomass smoke.",
  },
  nitrogen_dioxide: {
    key: "nitrogen_dioxide",
    name: "Nitrogen Dioxide",
    formula: "NO₂",
    defaultUnit: "μg/m³",
    who24hOrShortGuideline: 25,
    guidelineLabel: "WHO 24h guideline: 25 μg/m³",
    winterRole:
      "Builds up near busy streets during calm winter mornings and evenings, inflaming airways and forming secondary fine particles.",
    sources: "Diesel & petrol traffic, gas boilers, power generation.",
  },
  sulphur_dioxide: {
    key: "sulphur_dioxide",
    name: "Sulphur Dioxide",
    formula: "SO₂",
    defaultUnit: "μg/m³",
    who24hOrShortGuideline: 40,
    guidelineLabel: "WHO 24h guideline: 40 μg/m³",
    winterRole:
      "Emitted from coal and fuel oil burning in industry and heating; converts into acidic sulfate aerosols that worsen smog hazes.",
    sources: "Coal-fired power plants, industrial boilers, heavy fuel oil combustion, brick kilns.",
  },
  ozone: {
    key: "ozone",
    name: "Ground-Level Ozone",
    formula: "O₃",
    defaultUnit: "μg/m³",
    who24hOrShortGuideline: 100,
    guidelineLabel: "WHO 8h guideline: 100 μg/m³",
    winterRole:
      "Often lower in cold cloudy winter inversions than summer afternoons, though sunny midday episodes can still trigger airway irritation.",
    sources: "Formed in sunlight from NOₓ + volatile organic compounds (VOCs).",
  },
  carbon_monoxide: {
    key: "carbon_monoxide",
    name: "Carbon Monoxide",
    formula: "CO",
    defaultUnit: "μg/m³",
    who24hOrShortGuideline: 4000,
    guidelineLabel: "WHO 24h guideline: 4,000 μg/m³",
    winterRole:
      "Indicator of incomplete combustion from idling traffic and winter heating; reduces oxygen delivery at elevated levels.",
    sources: "Idling engines, solid-fuel stoves, poorly vented combustion appliances.",
  },
};
