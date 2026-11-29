import { afterEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { GET as getAirQuality } from "../app/api/air-quality/route";
import { GET as getGeocode } from "../app/api/geocode/route";
import {
  GET as getAssistantStatus,
  POST as postAssistant,
} from "../app/api/assistant/route";
import { mapOpenMeteoAirQuality } from "../lib/air-quality";

afterEach(() => {
  mock.restoreAll();
});

describe("API Route Handlers", () => {
  it("GET /api/air-quality rejects out-of-range coordinates with 400", async () => {
    const req = new NextRequest(
      "http://localhost:3000/api/air-quality?lat=120&lon=85"
    );
    const res = await getAirQuality(req);
    assert.equal(res.status, 400);
    const body = (await res.json()) as { error: string };
    assert.ok(body.error.includes("Invalid coordinates"));
  });

  it("GET /api/air-quality maps Open-Meteo AQ + weather and sets cache headers", async () => {
    mock.method(globalThis, "fetch", async (input: string | URL | Request) => {
      const url = input.toString();
      if (url.includes("air-quality-api.open-meteo.com")) {
        return new Response(
          JSON.stringify({
            latitude: 23.37,
            longitude: 85.34,
            utc_offset_seconds: 19800,
            timezone: "Asia/Kolkata",
            timezone_abbreviation: "IST",
            hourly: {
              time: ["2099-01-01T12:00", "2099-01-01T13:00"],
              us_aqi: [155, 148],
              european_aqi: [64, 60],
              pm2_5: [62.1, 58.4],
              pm10: [95, 90],
              ozone: [35, 38],
              nitrogen_dioxide: [28, 26],
              sulphur_dioxide: [14, 13],
              carbon_monoxide: [600, 580],
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({
          current: {
            temperature_2m: 21.4,
            relative_humidity_2m: 58,
            wind_speed_10m: 7.5,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    });

    const req = new NextRequest(
      "http://localhost:3000/api/air-quality?lat=23.3718&lon=85.3409&name=Lalpur,%20Ranchi&source=preset"
    );
    const res = await getAirQuality(req);
    assert.equal(res.status, 200);
    assert.ok(res.headers.get("Cache-Control")?.includes("s-maxage=900"));

    const data = (await res.json()) as {
      location: { name: string };
      weather: { temperatureC: number; windSpeedKmh: number } | null;
      hourlyNext24: Array<{ usAqi: number | null }>;
    };
    assert.equal(data.location.name, "Lalpur, Ranchi");
    assert.equal(data.weather?.temperatureC, 21.4);
    assert.equal(data.weather?.windSpeedKmh, 7.5);
    assert.equal(data.hourlyNext24.length, 2);
  });

  it("GET /api/air-quality returns 504 on upstream timeout", async () => {
    mock.method(globalThis, "fetch", async () => {
      const err = new Error("Timed out");
      err.name = "TimeoutError";
      throw err;
    });

    const req = new NextRequest(
      "http://localhost:3000/api/air-quality?lat=23.37&lon=85.34"
    );
    const res = await getAirQuality(req);
    assert.equal(res.status, 504);
  });

  it("GET /api/geocode enforces min query length and maps results", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/geocode?q=a");
    const badRes = await getGeocode(badReq);
    assert.equal(badRes.status, 400);

    mock.method(globalThis, "fetch", async () => {
      return new Response(
        JSON.stringify({
          results: [
            {
              id: 1,
              name: "Ranchi",
              latitude: 23.3432,
              longitude: 85.3094,
              country: "India",
              admin1: "Jharkhand",
              timezone: "Asia/Kolkata",
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    });

    const okReq = new NextRequest("http://localhost:3000/api/geocode?q=Ranchi");
    const okRes = await getGeocode(okReq);
    assert.equal(okRes.status, 200);
    const body = (await okRes.json()) as { results: Array<{ name: string }> };
    assert.equal(body.results[0]?.name, "Ranchi");
  });

  it("GET/POST /api/assistant validates payloads, enforces size limits, and checks key status", async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    const prevGoogle = process.env.GOOGLE_API_KEY;
    try {
      delete process.env.GEMINI_API_KEY;
      delete process.env.GOOGLE_API_KEY;

      const statusRes = await getAssistantStatus();
      assert.equal(statusRes.status, 200);
      assert.deepEqual(await statusRes.json(), { configured: false });

      const badJsonReq = new NextRequest("http://localhost:3000/api/assistant", {
        method: "POST",
        body: "{bad-json",
      });
      assert.equal((await postAssistant(badJsonReq)).status, 400);

      const bigReq = new NextRequest("http://localhost:3000/api/assistant", {
        method: "POST",
        body: "x".repeat(70_000),
      });
      assert.equal((await postAssistant(bigReq)).status, 413);

      const location = {
        name: "Ranchi",
        latitude: 23.37,
        longitude: 85.34,
        source: "preset" as const,
      };
      const summary = mapOpenMeteoAirQuality(
        {
          latitude: 23.37,
          longitude: 85.34,
          hourly: {
            time: ["2026-11-29T12:00"],
            us_aqi: [155],
            european_aqi: [64],
            pm2_5: [62],
            pm10: [95],
            ozone: [35],
            nitrogen_dioxide: [28],
            sulphur_dioxide: [14],
            carbon_monoxide: [600],
          },
        },
        location,
        Date.UTC(2026, 10, 29, 12, 0, 0)
      );

      const noKeyReq = new NextRequest("http://localhost:3000/api/assistant", {
        method: "POST",
        body: JSON.stringify({
          question: "Should we open windows?",
          scale: "us_aqi",
          location,
          summary,
        }),
      });
      const noKeyRes = await postAssistant(noKeyReq);
      assert.equal(noKeyRes.status, 503);
      const errBody = (await noKeyRes.json()) as { code?: string };
      assert.equal(errBody.code, "MISSING_API_KEY");
    } finally {
      if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = prevKey;
      if (prevGoogle === undefined) delete process.env.GOOGLE_API_KEY;
      else process.env.GOOGLE_API_KEY = prevGoogle;
    }
  });
});
