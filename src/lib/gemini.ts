import { GoogleGenAI } from "@google/genai";
import { classifyAqi, SCALE_METADATA } from "./aqi";
import {
  findBestOutdoorWindow,
  findPeakSmogHour,
  formatHourLabel,
  getScaleAqiValue,
} from "./air-quality";
import type { AssistantRequestPayload } from "./types";

const PER_MODEL_TIMEOUT_MS = 12_000;

/**
 * Ordered fastest-first among eligible free-tier Flash models so users get
 * sub-2s responses while retaining automatic failover on 503/429/timeout.
 */
const FALLBACK_FLASH_MODELS = [
  "gemini-3.1-flash-lite",
  "gemini-3-flash-preview",
  "gemini-3.8-flash",
];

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

  // Compact tabular encoding reduces input tokens ~60% for faster model latency
  const hourlyCompact = summary.hourlyNext24
    .slice(0, 24)
    .map(
      (h) =>
        `${h.time.slice(11, 16)}|aqi=${getScaleAqiValue(h, scale) ?? "na"}|pm25=${h.pm2_5 ?? "na"}|no2=${h.nitrogen_dioxide ?? "na"}`
    );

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
    "6. Keep answers concise (under ~150 words unless asked for detail), practical for families, and formatted with short bullet points.",
    "",
    "ACTIVE LOCATION FORECAST CONTEXT (JSON):",
    JSON.stringify(contextSnapshot),
  ].join("\n");
}

function readRawApiKey(): string | undefined {
  const rawKey =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_GENAI_API_KEY ||
    process.env.GEMINI_KEY;
  const cleaned = rawKey?.trim().replace(/^["']|["']$/g, "");
  return cleaned || undefined;
}

/**
 * Returns true when a server-side Gemini API key is configured.
 */
export function isGeminiConfigured(): boolean {
  return Boolean(readRawApiKey());
}

function resolveApiKey(): string {
  const apiKey = readRawApiKey();
  if (!apiKey) {
    throw new GeminiConfigError(
      "GEMINI_API_KEY is not detected on the server. If you recently added the environment variable in Vercel Settings, go to the Deployments tab in Vercel, click '...' on your deployment and select 'Redeploy' to apply it."
    );
  }
  return apiKey;
}

function getModelsToTry(): string[] {
  const configuredModel = process.env.GEMINI_MODEL?.trim();
  return Array.from(
    new Set(
      configuredModel
        ? [configuredModel, ...FALLBACK_FLASH_MODELS]
        : FALLBACK_FLASH_MODELS
    )
  );
}

function buildContents(payload: AssistantRequestPayload) {
  return [
    ...(payload.history ?? []).map((msg) => ({
      role: msg.role === "assistant" ? ("model" as const) : ("user" as const),
      parts: [{ text: msg.content }],
    })),
    {
      role: "user" as const,
      parts: [{ text: payload.question }],
    },
  ];
}

function buildModelConfig(model: string, systemInstruction: string) {
  const base = {
    systemInstruction,
    temperature: 0.25,
    maxOutputTokens: 480,
  };
  if (model === "gemini-3-flash-preview") {
    return { ...base, thinkingConfig: { thinkingBudget: 0 } };
  }
  return base;
}

function isRecoverableModelError(err: Error): boolean {
  const msg = err.message.toLowerCase();
  return (
    msg.includes("503") ||
    msg.includes("unavailable") ||
    msg.includes("high demand") ||
    msg.includes("404") ||
    msg.includes("not found") ||
    msg.includes("timeout") ||
    msg.includes("aborted")
  );
}

export async function generateGroundedAnswer(
  payload: AssistantRequestPayload
): Promise<{ answer: string; model: string }> {
  const apiKey = resolveApiKey();
  const modelsToTry = getModelsToTry();
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: PER_MODEL_TIMEOUT_MS },
  });

  const contents = buildContents(payload);
  const systemInstruction = buildGroundedSystemInstruction(payload);
  let lastError: Error | null = null;

  for (const model of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        config: buildModelConfig(model, systemInstruction),
      });

      const text = response.text?.trim();
      if (text) {
        return { answer: text, model };
      }
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (!isRecoverableModelError(lastError)) {
        throw lastError;
      }
    }
  }

  throw lastError ?? new Error("Unable to obtain a response from Gemini.");
}

export async function* streamGroundedAnswer(
  payload: AssistantRequestPayload
): AsyncGenerator<
  { type: "delta"; text: string } | { type: "done"; model: string }
> {
  const apiKey = resolveApiKey();
  const modelsToTry = getModelsToTry();
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: PER_MODEL_TIMEOUT_MS },
  });

  const contents = buildContents(payload);
  const systemInstruction = buildGroundedSystemInstruction(payload);
  let lastError: Error | null = null;

  for (const model of modelsToTry) {
    try {
      const stream = await ai.models.generateContentStream({
        model,
        contents,
        config: buildModelConfig(model, systemInstruction),
      });

      let emittedAny = false;
      for await (const chunk of stream) {
        const text = chunk.text;
        if (text) {
          emittedAny = true;
          yield { type: "delta", text };
        }
      }

      if (emittedAny) {
        yield { type: "done", model };
        return;
      }
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      if (!isRecoverableModelError(lastError)) {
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
