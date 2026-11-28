import { NextRequest, NextResponse } from "next/server";
import { mapOpenMeteoAirQuality, type OpenMeteoAirQualityResponse } from "@/lib/air-quality";
import { coordinatesQuerySchema } from "@/lib/validation";
import type { GeoLocation } from "@/lib/types";

const OPEN_METEO_AIR_QUALITY_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";
const REQUEST_TIMEOUT_MS = 10_000;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const parsed = coordinatesQuerySchema.safeParse({
    lat: searchParams.get("lat"),
    lon: searchParams.get("lon"),
    name: searchParams.get("name") ?? undefined,
    country: searchParams.get("country") ?? undefined,
    admin1: searchParams.get("admin1") ?? undefined,
    source: searchParams.get("source") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid coordinates provided.",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { lat, lon, name, country, admin1, source } = parsed.data;

  const upstreamUrl = new URL(OPEN_METEO_AIR_QUALITY_URL);
  upstreamUrl.searchParams.set("latitude", lat.toFixed(4));
  upstreamUrl.searchParams.set("longitude", lon.toFixed(4));
  upstreamUrl.searchParams.set(
    "hourly",
    [
      "pm10",
      "pm2_5",
      "carbon_monoxide",
      "nitrogen_dioxide",
      "sulphur_dioxide",
      "ozone",
      "european_aqi",
      "us_aqi",
    ].join(",")
  );
  upstreamUrl.searchParams.set("forecast_days", "5");
  upstreamUrl.searchParams.set("timezone", "auto");

  try {
    const upstreamResponse = await fetch(upstreamUrl.toString(), {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      next: { revalidate: 900 }, // 15-minute server cache for identical coordinates
    });

    if (!upstreamResponse.ok) {
      return NextResponse.json(
        {
          error: `Open-Meteo Air Quality service returned status ${upstreamResponse.status}.`,
        },
        { status: 502 }
      );
    }

    const raw = (await upstreamResponse.json()) as OpenMeteoAirQualityResponse;
    if (!raw?.hourly?.time || !Array.isArray(raw.hourly.time) || raw.hourly.time.length === 0) {
      return NextResponse.json(
        {
          error: "Open-Meteo returned no hourly air quality forecast data for this location.",
        },
        { status: 502 }
      );
    }

    const location: GeoLocation = {
      name: name ?? `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
      country,
      admin1,
      latitude: raw.latitude ?? lat,
      longitude: raw.longitude ?? lon,
      timezone: raw.timezone,
      source: source ?? "search",
    };

    const summary = mapOpenMeteoAirQuality(raw, location);

    return NextResponse.json(summary, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800",
      },
    });
  } catch (error) {
    const isTimeout =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    return NextResponse.json(
      {
        error: isTimeout
          ? "Air quality data request timed out. Please try again."
          : "Unable to reach Open-Meteo Air Quality API.",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}
