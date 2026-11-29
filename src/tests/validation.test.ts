import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mapOpenMeteoAirQuality } from "../lib/air-quality";
import {
  buildGroundedSystemInstruction,
  isGeminiConfigured,
} from "../lib/gemini";
import {
  assistantRequestSchema,
  coordinatesQuerySchema,
  geocodeQuerySchema,
} from "../lib/validation";
import type { GeoLocation } from "../lib/types";

const LOCATION: GeoLocation = {
  name: "Milan",
  country: "Italy",
  latitude: 45.4642,
  longitude: 9.19,
  source: "preset",
};

describe("API validation schemas", () => {
  it("validates coordinates within WGS84 bounds", () => {
    assert.equal(
      coordinatesQuerySchema.safeParse({ lat: "45.46", lon: "9.19" }).success,
      true
    );
    assert.equal(
      coordinatesQuerySchema.safeParse({ lat: "95", lon: "9.19" }).success,
      false
    );
    assert.equal(
      coordinatesQuerySchema.safeParse({ lat: "45.46", lon: "-200" }).success,
      false
    );
  });

  it("enforces minimum geocode query length", () => {
    assert.equal(geocodeQuerySchema.safeParse({ q: "a" }).success, false);
    assert.equal(geocodeQuerySchema.safeParse({ q: "Lahore" }).success, true);
  });

  it("validates assistant request payload and generates grounded instructions", () => {
    const summary = mapOpenMeteoAirQuality(
      {
        latitude: 45.46,
        longitude: 9.19,
        utc_offset_seconds: 3600,
        timezone: "Europe/Rome",
        timezone_abbreviation: "CET",
        hourly: {
          time: ["2026-11-28T12:00", "2026-11-28T13:00"],
          us_aqi: [110, 95],
          european_aqi: [48, 42],
          pm2_5: [39.2, 33.1],
          pm10: [55, 48],
          ozone: [22, 26],
          nitrogen_dioxide: [45, 40],
          sulphur_dioxide: [15, 12],
          carbon_monoxide: [null, 500],
        },
      },
      LOCATION,
      Date.UTC(2026, 10, 28, 11, 0, 0)
    );

    const payload = {
      question: "Is it okay to go for a jog this afternoon?",
      scale: "european_aqi" as const,
      location: LOCATION,
      summary,
      history: [],
    };

    assert.equal(assistantRequestSchema.safeParse(payload).success, true);

    const badPayload = { ...payload, question: "a" };
    assert.equal(assistantRequestSchema.safeParse(badPayload).success, false);

    const oversizedPayload = { ...payload, question: "x".repeat(801) };
    assert.equal(assistantRequestSchema.safeParse(oversizedPayload).success, false);

    summary.weather = { temperatureC: 18.5, windSpeedKmh: 5.2, humidityPct: 68 };
    const systemPrompt = buildGroundedSystemInstruction(payload);
    assert.ok(systemPrompt.includes("European AQI"));
    assert.ok(
      systemPrompt.includes("Never invent, guess, or fabricate readings")
    );
    assert.ok(
      systemPrompt.includes("Carbon Monoxide (CO) reading unavailable.")
    );
    assert.ok(systemPrompt.includes("18.5"));
    assert.ok(systemPrompt.includes("12:00|aqi=48"));
  });

  it("detects Gemini API key aliases and ignores blank values", () => {
    const prevGemini = process.env.GEMINI_API_KEY;
    const prevGoogle = process.env.GOOGLE_API_KEY;
    try {
      delete process.env.GEMINI_API_KEY;
      delete process.env.GOOGLE_API_KEY;
      assert.equal(isGeminiConfigured(), false);

      process.env.GEMINI_API_KEY = '  "test-key-123"  ';
      assert.equal(isGeminiConfigured(), true);

      delete process.env.GEMINI_API_KEY;
      process.env.GOOGLE_API_KEY = "alt-key-456";
      assert.equal(isGeminiConfigured(), true);
    } finally {
      if (prevGemini === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = prevGemini;
      if (prevGoogle === undefined) delete process.env.GOOGLE_API_KEY;
      else process.env.GOOGLE_API_KEY = prevGoogle;
    }
  });
});
