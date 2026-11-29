import type {
  AqiScale,
  HourlyAirPoint,
  OutdoorWindowRecommendation,
} from "./types";

function averageNums(nums: number[]): number | null {
  if (nums.length === 0) return null;
  const sum = nums.reduce((acc, n) => acc + n, 0);
  return Math.round((sum / nums.length) * 10) / 10;
}

/**
 * Extracts the numeric AQI value for the requested scale without mixing scales.
 */
export function getScaleAqiValue(
  point: HourlyAirPoint | null,
  scale: AqiScale
): number | null {
  if (!point) return null;
  return scale === "us_aqi" ? point.usAqi : point.europeanAqi;
}

/**
 * Formats an Open-Meteo timestamp (YYYY-MM-DDTHH:mm) into 12-hour clock text.
 */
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

function buildWindowRecommendation(
  pts: HourlyAirPoint[],
  avgAqi: number,
  scale: AqiScale
): OutdoorWindowRecommendation {
  const aqiVals = pts
    .map((p) => getScaleAqiValue(p, scale))
    .filter((v): v is number => v !== null);
  const peakAqi = aqiVals.length ? Math.max(...aqiVals) : avgAqi;
  const pm25Vals = pts
    .map((p) => p.pm2_5)
    .filter((v): v is number => v !== null);
  const avgPm25 = averageNums(pm25Vals);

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
  const endTime = `${pts[pts.length - 1].time.slice(0, 11)}${String(
    endHour
  ).padStart(2, "0")}:00`;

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

/**
 * Finds the cleanest contiguous 2-hour daytime window (06:00–20:00) in the next 24 hours.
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
    return buildWindowRecommendation(
      [only],
      getScaleAqiValue(only, scale)!,
      scale
    );
  }

  let bestPair: [HourlyAirPoint, HourlyAirPoint] = [candidates[0], candidates[1]];
  let bestAvg = Infinity;

  for (let i = 0; i < candidates.length - 1; i++) {
    const a = candidates[i];
    const b = candidates[i + 1];
    const hourA = Number(a.time.slice(11, 13));
    const hourB = Number(b.time.slice(11, 13));
    const dayA = a.time.slice(0, 10);
    const dayB = b.time.slice(0, 10);
    const isConsecutive =
      (dayA === dayB && hourB - hourA === 1) ||
      (dayA !== dayB && hourA === 23 && hourB === 0);

    if (!isConsecutive) continue;

    const avg =
      ((getScaleAqiValue(a, scale) ?? 0) + (getScaleAqiValue(b, scale) ?? 0)) /
      2;
    if (avg < bestAvg) {
      bestAvg = avg;
      bestPair = [a, b];
    }
  }

  if (bestAvg === Infinity) {
    const sorted = [...candidates].sort(
      (x, y) =>
        (getScaleAqiValue(x, scale) ?? 9999) -
        (getScaleAqiValue(y, scale) ?? 9999)
    );
    const top = sorted[0];
    return buildWindowRecommendation([top], getScaleAqiValue(top, scale)!, scale);
  }

  return buildWindowRecommendation(bestPair, Math.round(bestAvg), scale);
}

/**
 * Finds the peak pollution hour in the next 24-hour forecast on the active scale.
 */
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
