export type AqiScale = "us_aqi" | "european_aqi";

export type PollutantKey =
  | "pm2_5"
  | "pm10"
  | "nitrogen_dioxide"
  | "sulphur_dioxide"
  | "ozone"
  | "carbon_monoxide";

export interface GeoLocation {
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  source: "search" | "geolocation" | "preset";
}

export interface HourlyAirPoint {
  time: string; // ISO local timestamp returned by Open-Meteo (YYYY-MM-DDTHH:mm)
  usAqi: number | null;
  europeanAqi: number | null;
  pm2_5: number | null;
  pm10: number | null;
  ozone: number | null;
  nitrogen_dioxide: number | null;
  sulphur_dioxide: number | null;
  carbon_monoxide: number | null;
}

export interface DailyOverviewPoint {
  date: string; // YYYY-MM-DD
  label: string;
  usAqiMin: number | null;
  usAqiMax: number | null;
  usAqiAvg: number | null;
  europeanAqiMin: number | null;
  europeanAqiMax: number | null;
  europeanAqiAvg: number | null;
  pm25Max: number | null;
  pm25Avg: number | null;
  dominantBandLabel: string;
}

export interface OutdoorWindowRecommendation {
  startTime: string;
  endTime: string;
  avgAqi: number;
  peakAqi: number;
  avgPm25: number | null;
  scale: AqiScale;
  qualityNote: string;
  cautionLevel: "favorable" | "moderate" | "limit-exposure";
}

export interface WeatherSnapshot {
  temperatureC: number | null;
  windSpeedKmh: number | null;
  humidityPct: number | null;
}

export interface AirQualitySummary {
  location: GeoLocation;
  fetchedAt: string; // ISO UTC timestamp when fetched
  timezone: string;
  timezoneAbbreviation: string;
  utcOffsetSeconds: number;
  modelResolutionNote: string;
  attribution: string;
  current: HourlyAirPoint | null;
  currentIndex: number;
  hourlyNext24: HourlyAirPoint[];
  dailyOverview: DailyOverviewPoint[];
  pollutantUnits: Record<PollutantKey, string>;
  dataGaps: string[];
  weather?: WeatherSnapshot | null;
}

export interface IndoorCoachContext {
  cookingSource: "gas" | "electric-induction" | "solid-fuel";
  heatingSource: "clean-electric" | "gas-furnace" | "wood-coal-stove";
  hasAirPurifier: boolean;
  sensitiveGroupPresent: boolean;
  homeVentilation: "natural-windows" | "mechanical-hvac";
}

export interface AssistantMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AssistantRequestPayload {
  question: string;
  scale: AqiScale;
  location: GeoLocation;
  summary: AirQualitySummary;
  history?: AssistantMessage[];
  stream?: boolean;
}
