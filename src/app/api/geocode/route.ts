import { NextRequest, NextResponse } from "next/server";
import { geocodeQuerySchema } from "../../../lib/validation";
import type { GeoLocation } from "../../../lib/types";

const OPEN_METEO_GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search";
const REQUEST_TIMEOUT_MS = 8_000;

interface OpenMeteoGeocodeResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
  timezone?: string;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const parsed = geocodeQuerySchema.safeParse({
    q: searchParams.get("q"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid search query.",
      },
      { status: 400 }
    );
  }

  const upstreamUrl = new URL(OPEN_METEO_GEOCODE_URL);
  upstreamUrl.searchParams.set("name", parsed.data.q);
  upstreamUrl.searchParams.set("count", "6");
  upstreamUrl.searchParams.set("language", "en");
  upstreamUrl.searchParams.set("format", "json");

  try {
    const res = await fetch(upstreamUrl.toString(), {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      next: { revalidate: 86400 },
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `Geocoding service returned status ${res.status}.` },
        { status: 502 }
      );
    }

    const data = (await res.json()) as { results?: OpenMeteoGeocodeResult[] };
    const results: GeoLocation[] = (data.results ?? []).map((item) => ({
      name: item.name,
      country: item.country,
      admin1: item.admin1,
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: item.timezone,
      source: "search",
    }));

    return NextResponse.json(
      { results },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
        },
      }
    );
  } catch (error) {
    const isTimeout =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    return NextResponse.json(
      {
        error: isTimeout
          ? "Location search timed out. Please try again."
          : "Unable to reach Open-Meteo Geocoding API.",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}
