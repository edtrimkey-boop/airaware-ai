import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  classifyAqi,
  getLightSurfaceBadgeClasses,
  SCALE_METADATA,
} from "../lib/aqi";

describe("classifyAqi", () => {
  it("classifies US AQI bands accurately without mixing scales", () => {
    assert.equal(classifyAqi(25, "us_aqi")?.label, "Good");
    assert.equal(classifyAqi(50, "us_aqi")?.label, "Good");
    assert.equal(classifyAqi(51, "us_aqi")?.label, "Moderate");
    assert.equal(
      classifyAqi(125, "us_aqi")?.label,
      "Unhealthy for Sensitive Groups"
    );
    assert.equal(classifyAqi(175, "us_aqi")?.label, "Unhealthy");
    assert.equal(classifyAqi(250, "us_aqi")?.label, "Very Unhealthy");
    assert.equal(classifyAqi(350, "us_aqi")?.label, "Hazardous");
  });

  it("classifies European AQI (EEA) bands accurately on 0-100+ scale", () => {
    assert.equal(classifyAqi(15, "european_aqi")?.label, "Good");
    assert.equal(classifyAqi(35, "european_aqi")?.label, "Fair");
    assert.equal(classifyAqi(55, "european_aqi")?.label, "Moderate");
    assert.equal(classifyAqi(72, "european_aqi")?.label, "Poor");
    assert.equal(classifyAqi(95, "european_aqi")?.label, "Very Poor");
    assert.equal(classifyAqi(120, "european_aqi")?.label, "Extremely Poor");
  });

  it("treats the same numeric value differently per scale as required", () => {
    // 75 is Moderate on US AQI, but Poor on European AQI
    assert.equal(classifyAqi(75, "us_aqi")?.label, "Moderate");
    assert.equal(classifyAqi(75, "european_aqi")?.label, "Poor");
  });

  it("returns null for null, undefined, negative, or NaN inputs", () => {
    assert.equal(classifyAqi(null, "us_aqi"), null);
    assert.equal(classifyAqi(undefined, "european_aqi"), null);
    assert.equal(classifyAqi(-5, "us_aqi"), null);
    assert.equal(classifyAqi(Number.NaN, "us_aqi"), null);
  });

  it("exposes distinct scale metadata and light-surface badge fallbacks", () => {
    assert.equal(SCALE_METADATA.us_aqi.name, "US AQI");
    assert.equal(SCALE_METADATA.european_aqi.name, "European AQI");
    assert.ok(
      getLightSurfaceBadgeClasses(null, "us_aqi").includes("bg-slate-100")
    );
  });
});
