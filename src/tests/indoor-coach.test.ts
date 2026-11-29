import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mapOpenMeteoAirQuality } from "../lib/air-quality";
import { generateIndoorCoachAdvice } from "../lib/indoor-coach";
import type { GeoLocation, IndoorCoachContext } from "../lib/types";

const LOCATION: GeoLocation = {
  name: "Lalpur, Ranchi",
  admin1: "Jharkhand",
  country: "India",
  latitude: 23.3718,
  longitude: 85.3409,
  source: "preset",
};

function makeSummary(usAqi: number | null, europeanAqi: number | null) {
  return mapOpenMeteoAirQuality(
    {
      latitude: 23.37,
      longitude: 85.34,
      utc_offset_seconds: 19800,
      timezone: "Asia/Kolkata",
      timezone_abbreviation: "IST",
      hourly: {
        time: ["2026-11-29T13:00", "2026-11-29T14:00"],
        us_aqi: [usAqi, usAqi],
        european_aqi: [europeanAqi, europeanAqi],
        pm2_5: [usAqi !== null ? 80 : null, 75],
        pm10: [120, 110],
        ozone: [30, 32],
        nitrogen_dioxide: [40, 38],
        sulphur_dioxide: [15, 14],
        carbon_monoxide: [700, 680],
      },
    },
    LOCATION,
    Date.UTC(2026, 10, 29, 7, 30, 0)
  );
}

describe("generateIndoorCoachAdvice", () => {
  it("prioritizes sealing windows and running HEPA during severe outdoor smog", () => {
    const context: IndoorCoachContext = {
      cookingSource: "gas",
      heatingSource: "gas-furnace",
      hasAirPurifier: true,
      sensitiveGroupPresent: true,
      homeVentilation: "natural-windows",
    };

    const cards = generateIndoorCoachAdvice(makeSummary(210, 92), "us_aqi", context);
    assert.equal(cards.length, 4);
    assert.equal(cards[0].id, "ventilation-seal");
    assert.equal(cards[0].priority, "high");
    assert.equal(cards[1].id, "filtration-hepa");
    assert.equal(cards[2].id, "cooking-gas");
    assert.equal(cards[3].priority, "high");
  });

  it("recommends fresh-air exchange and DIY filtration when outdoor air is favorable", () => {
    const context: IndoorCoachContext = {
      cookingSource: "electric-induction",
      heatingSource: "clean-electric",
      hasAirPurifier: false,
      sensitiveGroupPresent: false,
      homeVentilation: "mechanical-hvac",
    };

    const cards = generateIndoorCoachAdvice(makeSummary(35, 18), "european_aqi", context);
    assert.equal(cards[0].id, "ventilation-open");
    assert.ok(cards[0].action.includes("HVAC"));
    assert.equal(cards[1].id, "filtration-diy");
    assert.equal(cards[2].id, "cooking-electric");
    assert.equal(cards[3].priority, "standard");
  });

  it("flags urgent solid-fuel cooking and wood-stove heating advice", () => {
    const context: IndoorCoachContext = {
      cookingSource: "solid-fuel",
      heatingSource: "wood-coal-stove",
      hasAirPurifier: false,
      sensitiveGroupPresent: true,
      homeVentilation: "natural-windows",
    };

    const cards = generateIndoorCoachAdvice(makeSummary(120, 50), "us_aqi", context);
    assert.equal(cards[2].id, "cooking-solid");
    assert.equal(cards[2].priority, "high");
    assert.equal(cards[3].id, "heating-wood");
    assert.equal(cards[3].priority, "high");
  });

  it("handles unavailable current AQI without crashing or inventing numbers", () => {
    const context: IndoorCoachContext = {
      cookingSource: "gas",
      heatingSource: "clean-electric",
      hasAirPurifier: false,
      sensitiveGroupPresent: false,
      homeVentilation: "natural-windows",
    };

    const cards = generateIndoorCoachAdvice(makeSummary(null, null), "us_aqi", context);
    assert.equal(cards[0].id, "ventilation-unknown");
  });
});
