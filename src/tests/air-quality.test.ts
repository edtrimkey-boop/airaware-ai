import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  findBestOutdoorWindow,
  findClosestCurrentIndex,
  findPeakSmogHour,
  formatHourLabel,
  mapOpenMeteoAirQuality,
  type OpenMeteoAirQualityResponse,
} from "../lib/air-quality";
import type { GeoLocation } from "../lib/types";

const SAMPLE_LOCATION: GeoLocation = {
  name: "Lahore",
  country: "Pakistan",
  latitude: 31.5497,
  longitude: 74.3436,
  source: "preset",
};

function buildSampleResponse(): OpenMeteoAirQualityResponse {
  const times: string[] = [];
  const usAqi: Array<number | null> = [];
  const europeanAqi: Array<number | null> = [];
  const pm25: Array<number | null> = [];
  const pm10: Array<number | null> = [];
  const o3: Array<number | null> = [];
  const no2: Array<number | null> = [];
  const so2: Array<number | null> = [];
  const co: Array<number | null> = [];

  for (let i = 0; i < 48; i++) {
    const day = i < 24 ? "2026-11-28" : "2026-11-29";
    const hour = i % 24;
    times.push(`${day}T${String(hour).padStart(2, "0")}:00`);

    const isTrough = hour >= 13 && hour <= 15;
    const isPeak = hour >= 20 && hour <= 22;

    usAqi.push(isTrough ? 95 : isPeak ? 210 : 155);
    europeanAqi.push(isTrough ? 45 : isPeak ? 95 : 70);
    pm25.push(isTrough ? 32 : isPeak ? 130 : 65);
    pm10.push(110);
    o3.push(hour === 0 ? null : 38);
    no2.push(42);
    so2.push(18);
    co.push(820);
  }

  return {
    latitude: 31.55,
    longitude: 74.34,
    utc_offset_seconds: 18000,
    timezone: "Asia/Karachi",
    timezone_abbreviation: "PKT",
    hourly_units: {
      pm2_5: "μg/m³",
      pm10: "μg/m³",
      ozone: "μg/m³",
      nitrogen_dioxide: "μg/m³",
      sulphur_dioxide: "μg/m³",
      carbon_monoxide: "μg/m³",
    },
    hourly: {
      time: times,
      us_aqi: usAqi,
      european_aqi: europeanAqi,
      pm2_5: pm25,
      pm10,
      ozone: o3,
      nitrogen_dioxide: no2,
      sulphur_dioxide: so2,
      carbon_monoxide: co,
    },
  };
}

describe("mapOpenMeteoAirQuality", () => {
  it("aligns current hour to location UTC offset and preserves null gaps without fabrication", () => {
    const nowUtcMs = Date.UTC(2026, 10, 27, 19, 0, 0);
    const summary = mapOpenMeteoAirQuality(
      buildSampleResponse(),
      SAMPLE_LOCATION,
      nowUtcMs
    );

    assert.equal(summary.currentIndex, 0);
    assert.equal(summary.current?.time, "2026-11-28T00:00");
    assert.equal(summary.current?.ozone, null);
    assert.ok(summary.dataGaps.includes("Ozone (O3) reading unavailable."));
    assert.equal(summary.hourlyNext24.length, 24);
    assert.equal(summary.dailyOverview.length, 2);
    assert.ok(summary.modelResolutionNote.includes("45 km"));
  });

  it("identifies European CAMS ~11 km resolution for European coordinates", () => {
    const milan: GeoLocation = {
      name: "Milan",
      country: "Italy",
      latitude: 45.4642,
      longitude: 9.19,
      source: "preset",
    };
    const nowUtcMs = Date.UTC(2026, 10, 27, 19, 0, 0);
    const summary = mapOpenMeteoAirQuality(buildSampleResponse(), milan, nowUtcMs);
    assert.ok(summary.modelResolutionNote.includes("11 km"));
  });

  it("selects the lowest daytime 2-hour outdoor window and peak smog hour", () => {
    const nowUtcMs = Date.UTC(2026, 10, 27, 19, 0, 0);
    const summary = mapOpenMeteoAirQuality(
      buildSampleResponse(),
      SAMPLE_LOCATION,
      nowUtcMs
    );

    const bestUs = findBestOutdoorWindow(summary.hourlyNext24, "us_aqi");
    assert.ok(bestUs !== null);
    assert.equal(bestUs.startTime, "2026-11-28T13:00");
    assert.equal(bestUs.avgAqi, 95);
    assert.equal(bestUs.cautionLevel, "moderate");

    const bestEu = findBestOutdoorWindow(summary.hourlyNext24, "european_aqi");
    assert.equal(bestEu?.avgAqi, 45);

    const peak = findPeakSmogHour(summary.hourlyNext24, "us_aqi");
    assert.equal(peak?.usAqi, 210);
  });

  it("handles formatting, empty arrays, and severe limit-exposure windows", () => {
    assert.equal(formatHourLabel("2026-11-28T00:00"), "12:00 AM");
    assert.equal(formatHourLabel("2026-11-28T12:00"), "12:00 PM");
    assert.equal(formatHourLabel("2026-11-28T18:00"), "6:00 PM");

    assert.equal(findClosestCurrentIndex([], Date.now(), 0), -1);
    assert.equal(findBestOutdoorWindow([], "us_aqi"), null);

    const severe = mapOpenMeteoAirQuality(
      {
        latitude: 31.55,
        longitude: 74.34,
        hourly: {
          time: ["2026-11-28T10:00", "2026-11-28T11:00"],
          us_aqi: [240, 260],
          european_aqi: [95, 105],
        },
      },
      SAMPLE_LOCATION,
      Date.UTC(2026, 10, 28, 10, 0, 0)
    );
    const windowRec = findBestOutdoorWindow(severe.hourlyNext24, "us_aqi");
    assert.equal(windowRec?.cautionLevel, "limit-exposure");
  });
});
