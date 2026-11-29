import { GoogleGenAI } from "@google/genai";
import { classifyAqi, SCALE_METADATA } from "./aqi";
import {
  findBestOutdoorWindow,
  findPeakSmogHour,
  formatHourLabel,
  getScaleAqiValue,
} from "./air-quality";
import type { AssistantRequestPayload } from "./types";

export function buildGroundedSystemInstruction(
  payload: Pick<AssistantRequestPayload, "scale" | "location" | "summary">
): string {
  const { scale, location, summary } = payload;
  const scaleMeta = SCALE_METADATA[scale];
  const current = summary.current;
  const currentAqi = getScaleAqiValue(current, scale);
  const band = classifyAqi(currentAqi, scale);
  const bestWindow = findBestOutdoorWindow(summary.hourlyNext24, scale);
  const peakHour = findPeakSmogHour(summary.hourlyNext24, scale);

  const locationDisplay = [location.name, location.admin1, location.country]
    .filter(Boolean)
    .join(", ");

  const hourlyCompact = summary.hourlyNext24.slice(0, 24).map((h) => ({
    time: h.time,
    aqi: getScaleAqiValue(h, scale),
    pm2_5: h.pm2_5,
    pm10: h.pm10,
    no2: h.nitrogen_dioxide,
    o3: h.ozone,
  }));

  const contextSnapshot = {
    location: locationDisplay,
    coordinates: { lat: location.latitude, lon: location.longitude },
    timezone: summary.timezone,
    fetchedAtUtc: summary.fetchedAt,
    activeAqiScale: scaleMeta.name,
    activeScaleRange: scaleMeta.rangeLabel,
    modelNote: summary.modelResolutionNote,
    currentReading: current
      ? {
          hour: current.time,
          aqi: currentAqi,
          aqiCategory: band?.label ?? "Unavailable",
          pm2_5: current.pm2_5,
          pm10: current.pm10,
          ozone: current.ozone,
          nitrogen_dioxide: current.nitrogen_dioxide,
          sulphur_dioxide: current.sulphur_dioxide,
          carbon_monoxide: current.carbon_monoxide,
          units: summary.pollutantUnits,
        }
      : null,
    weatherContext: summary.weather ?? null,
    bestOutdoorWindow24h: bestWindow
      ? {
          from: formatHourLabel(bestWindow.startTime),
          to: formatHourLabel(bestWindow.endTime),
          avgAqi: bestWindow.avgAqi,
          peakAqi: bestWindow.peakAqi,
          avgPm25: bestWindow.avgPm25,
          cautionLevel: bestWindow.cautionLevel,
        }
      : null,
    peakSmogHour24h: peakHour
      ? {
          time: formatHourLabel(peakHour.time),
          aqi: getScaleAqiValue(peakHour, scale),
          pm2_5: peakHour.pm2_5,
        }
      : null,
    next24Hours: hourlyCompact,
    fiveDayOverview: summary.dailyOverview.map((d) => ({
      date: d.date,
      aqiMin: scale === "us_aqi" ? d.usAqiMin : d.europeanAqiMin,
      aqiMax: scale === "us_aqi" ? d.usAqiMax : d.europeanAqiMax,
      aqiAvg: scale === "us_aqi" ? d.usAqiAvg : d.europeanAqiAvg,
      pm25Max: d.pm25Max,
    })),
    dataGaps: summary.dataGaps,
  };

  return [
    "You are AirAware AI, an urban air-quality and winter-smog preparedness assistant.",
    "STRICT GROUNDING & SAFETY RULES:",
    "1. Use ONLY the live forecast context JSON below when citing numbers, timestamps, pollutant values, or AQI categories. Never invent, guess, or fabricate readings.",
    "2. Never claim that you directly measure air quality or operate sensors; state clearly when asked that values come from Open-Meteo / Copernicus Atmosphere Monitoring Service (CAMS) modeled forecasts.",
    `3. Always specify the active scale (${scaleMeta.name}) when referencing AQI numbers. Never mix or convert between US AQI and European AQI.`,
    "4. If a metric is null or listed in dataGaps, explicitly tell the user that data is unavailable rather than estimating.",
    "5. Do NOT provide medical diagnoses, prescriptions, or individualized clinical treatment. For respiratory distress, chest pain, severe wheezing, or emergencies, advise seeking urgent medical care.",
    "6. Keep answers clear, empathetic, practical for families, and structured with concise bullet points when helpful.",
    "",
    "ACTIVE LOCATION FORECAST CONTEXT (JSON):",
    JSON.stringify(contextSnapshot),
  ].join("\n");
}

const FALLBACK_FLASH_MODELS = [
  "gemini-3.8-flash",
  "gemini-3.1-flash-lite",
  "gemini-3-flash-preview",
];

export async function generateGroundedAnswer(
  payload: AssistantRequestPayload
): Promise<{ answer: string; model: string }> {
  const rawKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY ||
    process.env.GEMINI_KEY;
  const apiKey = rawKey?.trim().replace(/^["']|["']$/g, "");

  if (!apiKey) {
    throw new GeminiConfigError(
      "GEMINI_API_KEY is not detected on the server. If you recently added the environment variable in Vercel Settings, go to the Deployments tab in Vercel, click '...' on your deployment and select 'Redeploy' to apply it."
    );
  }

  const configuredModel = process.env.GEMINI_MODEL?.trim();
  const modelsToTry = Array.from(
    new Set(
      configuredModel
        ? [configuredModel, ...FALLBACK_FLASH_MODELS]
        : FALLBACK_FLASH_MODELS
    )
  );

  const ai = new GoogleGenAI({ apiKey });

  const contents = [
    ...(payload.history ?? []).map((msg) => ({
      role: msg.role === "assistant" ? ("model" as const) : ("user" as const),
      parts: [{ text: msg.content }],
    })),
    {
      role: "user" as const,
      parts: [{ text: payload.question }],
    },
  ];

  const systemInstruction = buildGroundedSystemInstruction(payload);
  let lastError: Error | null = null;

  for (const model of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          temperature: 0.25,
          maxOutputTokens: 700,
        },
      });

      const text = response.text?.trim();
      if (text) {
        return { answer: text, model };
      }
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      const errMsg = lastError.message.toLowerCase();
      // If error is high demand (503) or model unavailable/not found (404), try next model
      const isRecoverable =
        errMsg.includes("503") ||
        errMsg.includes("unavailable") ||
        errMsg.includes("high demand") ||
        errMsg.includes("404") ||
        errMsg.includes("not found");

      if (!isRecoverable) {
        throw lastError;
      }
    }
  }

  throw lastError ?? new Error("Unable to obtain a response from Gemini.");
}

export class GeminiConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeminiConfigError";
  }
}
