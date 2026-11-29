import { classifyAqi } from "./aqi";
import type {
  AirQualitySummary,
  AqiScale,
  DailyOverviewPoint,
  GeoLocation,
  HourlyAirPoint,
  OutdoorWindowRecommendation,
  PollutantKey,
} from "./types";

export interface OpenMeteoAirQualityResponse {
  latitude: number;
  longitude: number;
  utc_offset_seconds?: number;
  timezone?: string;
  timezone_abbreviation?: string;
  hourly_units?: Partial<Record<string, string>>;
  hourly?: {
    time?: string[];
    us_aqi?: Array<number | null>;
    european_aqi?: Array<number | null>;
    pm2_5?: Array<number | null>;
    pm10?: Array<number | null>;
    ozone?: Array<number | null>;
    nitrogen_dioxide?: Array<number | null>;
    sulphur_dioxide?: Array<number | null>;
    carbon_monoxide?: Array<number | null>;
  };
}

function toFiniteOrNull(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val)) {
    return Math.round(val * 10) / 10;
  }
  return null;
}

/**
 * Formats an ISO-like date string "YYYY-MM-DDTHH:mm" for the target location's UTC offset
 * so we align the current hour reliably against Open-Meteo's `timezone=auto` timestamps.
 */
export function getLocalHourKey(nowUtcMs: number, utcOffsetSeconds: number): string {
  const shifted = new Date(nowUtcMs + utcOffsetSeconds * 1000);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  const hour = String(shifted.getUTCHours()).padStart(2, "0");
  return `${year}-${month}-${day}T${hour}:00`;
}

export function findClosestCurrentIndex(
  times: string[],
  nowUtcMs: number,
  utcOffsetSeconds: number
): number {
  if (times.length === 0) return -1;
  const targetKey = getLocalHourKey(nowUtcMs, utcOffsetSeconds);
  const exactIdx = times.indexOf(targetKey);
  if (exactIdx !== -1) return exactIdx;

  // Fallback to the latest timestamp at or before targetKey, else 0
  let bestIdx = 0;
  for (let i = 0; i < times.length; i++) {
    if (times[i] <= targetKey) {
      bestIdx = i;
    } else {
      break;
    }
  }
  return bestIdx;
}

function formatDayLabel(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const utcDate = new Date(Date.UTC(y, m - 1, d));
  return utcDate.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function average(nums: number[]): number | null {
  if (nums.length === 0) return null;
  const sum = nums.reduce((acc, n) => acc + n, 0);
  return Math.round((sum / nums.length) * 10) / 10;
}

const GAP_FIELD_LABELS: ReadonlyArray<{
  key: keyof Pick<
    HourlyAirPoint,
    | "usAqi"
    | "europeanAqi"
    | "pm2_5"
    | "pm10"
    | "ozone"
    | "nitrogen_dioxide"
    | "sulphur_dioxide"
    | "carbon_monoxide"
  >;
  message: string;
}> = [
  { key: "usAqi", message: "US AQI index unavailable for current hour." },
  {
    key: "europeanAqi",
    message: "European AQI index unavailable for current hour.",
  },
  { key: "pm2_5", message: "PM2.5 reading unavailable." },
  { key: "pm10", message: "PM10 reading unavailable." },
  { key: "ozone", message: "Ozone (O3) reading unavailable." },
  {
    key: "nitrogen_dioxide",
    message: "Nitrogen Dioxide (NO2) reading unavailable.",
  },
  {
    key: "sulphur_dioxide",
    message: "Sulphur Dioxide (SO2) reading unavailable.",
  },
  { key: "carbon_monoxide", message: "Carbon Monoxide (CO) reading unavailable." },
];

function collectDataGaps(current: HourlyAirPoint | null): string[] {
  if (!current) {
    return ["Current-hour forecast reading is unavailable from Open-Meteo."];
  }
  return GAP_FIELD_LABELS.filter(({ key }) => current[key] === null).map(
    ({ message }) => message
  );
}

function buildDailyOverview(
  allPoints: HourlyAirPoint[],
  startDay?: string
): DailyOverviewPoint[] {
  const byDay = new Map<string, HourlyAirPoint[]>();
  for (const pt of allPoints) {
    const day = pt.time.slice(0, 10);
    if (startDay && day < startDay) continue;
    const list = byDay.get(day) ?? [];
    list.push(pt);
    byDay.set(day, list);
  }

  return Array.from(byDay.entries())
    .slice(0, 5)
    .map(([date, pts]) => {
      const usVals = pts
        .map((p) => p.usAqi)
        .filter((v): v is number => v !== null);
      const euVals = pts
        .map((p) => p.europeanAqi)
        .filter((v): v is number => v !== null);
      const pm25Vals = pts
        .map((p) => p.pm2_5)
        .filter((v): v is number => v !== null);

      const usMax = usVals.length ? Math.max(...usVals) : null;
      const band = classifyAqi(usMax, "us_aqi");

      return {
        date,
        label: formatDayLabel(date),
        usAqiMin: usVals.length ? Math.min(...usVals) : null,
        usAqiMax: usMax,
        usAqiAvg: average(usVals),
        europeanAqiMin: euVals.length ? Math.min(...euVals) : null,
        europeanAqiMax: euVals.length ? Math.max(...euVals) : null,
        europeanAqiAvg: average(euVals),
        pm25Max: pm25Vals.length ? Math.max(...pm25Vals) : null,
        pm25Avg: average(pm25Vals),
        dominantBandLabel: band?.shortLabel ?? "Unavailable",
      };
    });
}

function getCamsResolutionNote(latitude: number, longitude: number): string {
  const inEuropeCams =
    latitude >= 25 && latitude <= 72 && longitude >= -25 && longitude <= 45;

  return inEuropeCams
    ? "Modeled hourly forecast from Copernicus Atmosphere Monitoring Service (CAMS European ~11 km grid). Regional model values may differ from roadside ground sensors."
    : "Modeled forecast from Copernicus Atmosphere Monitoring Service (CAMS Global ~45 km grid, 3-hourly model interpolated to hourly). Regional model values may differ from local ground stations.";
}

/**
 * Normalizes an Open-Meteo Air Quality API response into our typed AirQualitySummary
 * without fabricating or interpolating missing sensor values.
 */
export function mapOpenMeteoAirQuality(
  raw: OpenMeteoAirQualityResponse,
  location: GeoLocation,
  nowUtcMs: number = Date.now()
): AirQualitySummary {
  const hourly = raw.hourly ?? {};
  const times = Array.isArray(hourly.time) ? hourly.time : [];
  const utcOffsetSeconds = raw.utc_offset_seconds ?? 0;

  const allPoints: HourlyAirPoint[] = times.map((time, idx) => ({
    time,
    usAqi: toFiniteOrNull(hourly.us_aqi?.[idx]),
    europeanAqi: toFiniteOrNull(hourly.european_aqi?.[idx]),
    pm2_5: toFiniteOrNull(hourly.pm2_5?.[idx]),
    pm10: toFiniteOrNull(hourly.pm10?.[idx]),
    ozone: toFiniteOrNull(hourly.ozone?.[idx]),
    nitrogen_dioxide: toFiniteOrNull(hourly.nitrogen_dioxide?.[idx]),
    sulphur_dioxide: toFiniteOrNull(hourly.sulphur_dioxide?.[idx]),
    carbon_monoxide: toFiniteOrNull(hourly.carbon_monoxide?.[idx]),
  }));

  const currentIndex = findClosestCurrentIndex(times, nowUtcMs, utcOffsetSeconds);
  const current = currentIndex >= 0 ? allPoints[currentIndex] ?? null : null;
  const hourlyNext24 =
    currentIndex >= 0 ? allPoints.slice(currentIndex, currentIndex + 24) : [];

  const startDay = current?.time.slice(0, 10) ?? allPoints[0]?.time.slice(0, 10);
  const dailyOverview = buildDailyOverview(allPoints, startDay);

  const units = raw.hourly_units ?? {};
  const pollutantUnits: Record<PollutantKey, string> = {
    pm2_5: units.pm2_5 ?? "μg/m³",
    pm10: units.pm10 ?? "μg/m³",
    ozone: units.ozone ?? "μg/m³",
    nitrogen_dioxide: units.nitrogen_dioxide ?? "μg/m³",
    sulphur_dioxide: units.sulphur_dioxide ?? "μg/m³",
    carbon_monoxide: units.carbon_monoxide ?? "μg/m³",
  };

  const dataGaps = collectDataGaps(current);
  const modelResolutionNote = getCamsResolutionNote(
    location.latitude,
    location.longitude
  );

  return {
    location: {
      ...location,
      timezone: raw.timezone ?? location.timezone ?? "UTC",
    },
    fetchedAt: new Date(nowUtcMs).toISOString(),
    timezone: raw.timezone ?? "UTC",
    timezoneAbbreviation: raw.timezone_abbreviation ?? "UTC",
    utcOffsetSeconds,
    modelResolutionNote,
    attribution:
      "Air quality forecast data by Open-Meteo (CC BY 4.0) using Copernicus Atmosphere Monitoring Service (CAMS) information.",
    current,
    currentIndex,
    hourlyNext24,
    dailyOverview,
    pollutantUnits,
    dataGaps,
  };
}

export function getScaleAqiValue(point: HourlyAirPoint | null, scale: AqiScale): number | null {
  if (!point) return null;
  return scale === "us_aqi" ? point.usAqi : point.europeanAqi;
}

export function formatHourLabel(isoTime: string): string {
  const hourPart = isoTime.slice(11, 16);
  if (!hourPart) return isoTime;
  const [hStr, mStr] = hourPart.split(":");
  const h = Number(hStr);
  if (!Number.isFinite(h)) return hourPart;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mStr ?? "00"} ${suffix}`;
}

/**
 * Finds the best contiguous 2-hour daytime outdoor window (06:00 - 20:00 local time)
 * in the next 24 hours based strictly on actual forecast AQI values.
 */
export function findBestOutdoorWindow(
  hourlyNext24: HourlyAirPoint[],
  scale: AqiScale
): OutdoorWindowRecommendation | null {
  const daytimeWithValues = hourlyNext24.filter((pt) => {
    const hour = Number(pt.time.slice(11, 13));
    const val = getScaleAqiValue(pt, scale);
    return Number.isFinite(hour) && hour >= 6 && hour <= 20 && val !== null;
  });

  const candidates =
    daytimeWithValues.length >= 2
      ? daytimeWithValues
      : hourlyNext24.filter((pt) => getScaleAqiValue(pt, scale) !== null);

  if (candidates.length === 0) return null;

  if (candidates.length === 1) {
    const only = candidates[0];
    const val = getScaleAqiValue(only, scale)!;
    return buildWindowRecommendation([only], val, scale);
  }

  let bestPair: [HourlyAirPoint, HourlyAirPoint] = [candidates[0], candidates[1]];
  let bestAvg = Infinity;

  for (let i = 0; i < candidates.length - 1; i++) {
    const a = candidates[i];
    const b = candidates[i + 1];
    // Ensure consecutive hours when picking a 2-hour block
    const hourA = Number(a.time.slice(11, 13));
    const hourB = Number(b.time.slice(11, 13));
    const dayA = a.time.slice(0, 10);
    const dayB = b.time.slice(0, 10);
    const isConsecutive =
      (dayA === dayB && hourB - hourA === 1) || (dayA !== dayB && hourA === 23 && hourB === 0);

    if (!isConsecutive) continue;

    const avg = ((getScaleAqiValue(a, scale) ?? 0) + (getScaleAqiValue(b, scale) ?? 0)) / 2;
    if (avg < bestAvg) {
      bestAvg = avg;
      bestPair = [a, b];
    }
  }

  if (bestAvg === Infinity) {
    // No consecutive pair in daytime; pick lowest single hour
    const sorted = [...candidates].sort(
      (x, y) => (getScaleAqiValue(x, scale) ?? 9999) - (getScaleAqiValue(y, scale) ?? 9999)
    );
    const top = sorted[0];
    return buildWindowRecommendation([top], getScaleAqiValue(top, scale)!, scale);
  }

  return buildWindowRecommendation(bestPair, Math.round(bestAvg), scale);
}

function buildWindowRecommendation(
  pts: HourlyAirPoint[],
  avgAqi: number,
  scale: AqiScale
): OutdoorWindowRecommendation {
  const aqiVals = pts
    .map((p) => getScaleAqiValue(p, scale))
    .filter((v): v is number => v !== null);
  const peakAqi = aqiVals.length ? Math.max(...aqiVals) : avgAqi;
  const pm25Vals = pts.map((p) => p.pm2_5).filter((v): v is number => v !== null);
  const avgPm25 = average(pm25Vals);

  const highThreshold = scale === "us_aqi" ? 150 : 60;
  const modThreshold = scale === "us_aqi" ? 50 : 40;

  let cautionLevel: OutdoorWindowRecommendation["cautionLevel"] = "favorable";
  let qualityNote =
    "Lowest forecasted pollution window in the next 24 hours—suitable for outdoor errands or light exercise.";

  if (peakAqi > highThreshold) {
    cautionLevel = "limit-exposure";
    qualityNote =
      "Even the cleanest forecasted window remains elevated. Keep essential trips brief, avoid heavy exertion, and consider an N95/FFP2 mask.";
  } else if (peakAqi > modThreshold) {
    cautionLevel = "moderate";
    qualityNote =
      "Relatively cleaner window between smog peaks, though sensitive groups should keep exertion moderate.";
  }

  const startTime = pts[0].time;
  const lastHour = Number(pts[pts.length - 1].time.slice(11, 13));
  const endHour = Number.isFinite(lastHour) ? (lastHour + 1) % 24 : 0;
  const endTime = `${pts[pts.length - 1].time.slice(0, 11)}${String(endHour).padStart(
    2,
    "0"
  )}:00`;

  return {
    startTime,
    endTime,
    avgAqi,
    peakAqi,
    avgPm25,
    scale,
    qualityNote,
    cautionLevel,
  };
}

export function findPeakSmogHour(
  hourlyNext24: HourlyAirPoint[],
  scale: AqiScale
): HourlyAirPoint | null {
  let peak: HourlyAirPoint | null = null;
  let peakVal = -Infinity;
  for (const pt of hourlyNext24) {
    const val = getScaleAqiValue(pt, scale);
    if (val !== null && val > peakVal) {
      peakVal = val;
      peak = pt;
    }
  }
  return peak;
}
