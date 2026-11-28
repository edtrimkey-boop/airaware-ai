import { classifyAqi } from "./aqi";
import { findBestOutdoorWindow, formatHourLabel, getScaleAqiValue } from "./air-quality";
import type { AirQualitySummary, AqiScale, IndoorCoachContext } from "./types";

export interface IndoorAdviceCard {
  id: string;
  category: "Ventilation" | "Filtration" | "Cooking Smoke" | "Heating & Dust";
  priority: "high" | "medium" | "standard";
  title: string;
  action: string;
  rationale: string;
}

export function generateIndoorCoachAdvice(
  summary: AirQualitySummary,
  scale: AqiScale,
  context: IndoorCoachContext
): IndoorAdviceCard[] {
  const currentAqi = getScaleAqiValue(summary.current, scale);
  const band = classifyAqi(currentAqi, scale);
  const bestWindow = findBestOutdoorWindow(summary.hourlyNext24, scale);

  const isElevatedOrWorse =
    currentAqi !== null && (scale === "us_aqi" ? currentAqi > 100 : currentAqi > 40);
  const isSevere =
    currentAqi !== null && (scale === "us_aqi" ? currentAqi > 150 : currentAqi > 60);

  const cards: IndoorAdviceCard[] = [];

  // 1. Ventilation timing
  if (currentAqi === null) {
    cards.push({
      id: "ventilation-unknown",
      category: "Ventilation",
      priority: "medium",
      title: "Check outdoor haze visually before airing out",
      action:
        "Live AQI for this hour is unavailable. Wait for forecast data or ventilate briefly only when outdoor air looks clear and traffic is light.",
      rationale: "Opening windows during stagnant winter inversions traps fine particles indoors.",
    });
  } else if (isSevere) {
    cards.push({
      id: "ventilation-seal",
      category: "Ventilation",
      priority: "high",
      title: "Keep windows closed and seal drafts",
      action: bestWindow
        ? `Avoid cross-ventilation now (${band?.label}). If indoor CO2 builds up, crack a window briefly for 5–10 minutes during ${formatHourLabel(bestWindow.startTime)}–${formatHourLabel(bestWindow.endTime)} while running filtration.`
        : "Keep exterior windows and doors closed, and place rolled towels or weatherstripping along drafty window frames.",
      rationale: `Current outdoor ${scale === "us_aqi" ? "US AQI" : "European AQI"} is ${Math.round(currentAqi)} (${band?.label}).`,
    });
  } else if (isElevatedOrWorse) {
    cards.push({
      id: "ventilation-timed",
      category: "Ventilation",
      priority: "high",
      title: "Time brief ventilation to the cleanest hours",
      action: bestWindow
        ? `Keep windows shut during peak smog and air out rooms for 15 minutes around ${formatHourLabel(bestWindow.startTime)}–${formatHourLabel(bestWindow.endTime)} (forecast ~${bestWindow.avgAqi}).`
        : "Keep roadside-facing windows closed during morning and evening rush hours.",
      rationale:
        "Winter inversions trap exhaust and smoke near ground level overnight and early morning; short midday airing limits particle buildup.",
    });
  } else {
    cards.push({
      id: "ventilation-open",
      category: "Ventilation",
      priority: "standard",
      title: "Safe window for fresh-air exchange",
      action:
        context.homeVentilation === "mechanical-hvac"
          ? "Set HVAC to bring in fresh outdoor air or open opposite windows for 15–20 minutes to flush indoor CO2 and VOCs."
          : "Open windows on opposite sides of the home for 15–20 minutes away from busy roads to refresh indoor air.",
      rationale: `Outdoor ${scale === "us_aqi" ? "US AQI" : "European AQI"} is ${Math.round(currentAqi)} (${band?.label ?? "favorable"}).`,
    });
  }

  // 2. Filtration
  if (context.hasAirPurifier) {
    cards.push({
      id: "filtration-hepa",
      category: "Filtration",
      priority: isElevatedOrWorse ? "high" : "standard",
      title: isSevere
        ? "Run HEPA purifier continuously in a clean-air room"
        : "Optimize HEPA placement & fan speed",
      action: isSevere
        ? "Keep your HEPA purifier running on medium-high in the bedroom or main living room with doors closed to create a clean-air shelter."
        : "Place the purifier at least 1 meter from walls, disable ionizer/ozone modes, and run it continuously on auto or medium.",
      rationale:
        "True HEPA (H13/MERV-13+) captures >99% of PM2.5 particles without generating harmful ozone.",
    });
  } else {
    cards.push({
      id: "filtration-diy",
      category: "Filtration",
      priority: isElevatedOrWorse ? "high" : "medium",
      title: "Build a low-cost MERV-13 clean-air setup",
      action:
        context.homeVentilation === "mechanical-hvac"
          ? "Upgrade your HVAC return filter to MERV-13 (if your blower supports it) and set the fan to 'On' rather than 'Auto' during smog spikes."
          : "Consider a portable True HEPA unit or tape a MERV-13 furnace filter securely to a 20-inch box fan (Corsi-Rosenthal style) for bedrooms.",
      rationale:
        "Standard fiberglass filters miss PM2.5; MERV-13 or True HEPA media sharply cuts indoor fine particulate exposure.",
    });
  }

  // 3. Cooking smoke
  if (context.cookingSource === "solid-fuel") {
    cards.push({
      id: "cooking-solid",
      category: "Cooking Smoke",
      priority: "high",
      title: "Urgently reduce indoor biomass/coal cooking smoke",
      action:
        "Vent cooking smoke directly outside via a chimney or exhaust fan, switch to cleaner electric/induction or LPG where feasible, and keep children out of the kitchen while cooking.",
      rationale:
        "Indoor wood, charcoal, or dung combustion produces PM2.5 and carbon monoxide levels often far higher than outdoor winter smog.",
    });
  } else if (context.cookingSource === "gas") {
    cards.push({
      id: "cooking-gas",
      category: "Cooking Smoke",
      priority: "high",
      title: "Run range hood & cook on back burners",
      action:
        "Always switch on an exterior-vented exhaust hood before lighting gas burners, use rear burners (better capture), and use electric kettles or pressure cookers to cut NO2 and ultrafine particles.",
      rationale:
        "Gas stoves emit NO2 and fine aerosols directly into living spaces, compounding outdoor winter pollution.",
    });
  } else {
    cards.push({
      id: "cooking-electric",
      category: "Cooking Smoke",
      priority: "standard",
      title: "Control cooking aerosols with lids & lower oil heat",
      action:
        "Cover pans while simmering, keep frying below oil smoke points, and run your exhaust fan or kitchen HEPA purifier for 15 minutes after cooking.",
      rationale:
        "Even with electric or induction cooking, high-heat frying releases significant fine particulate aerosols.",
    });
  }

  // 4. Heating & Dust
  if (context.heatingSource === "wood-coal-stove") {
    cards.push({
      id: "heating-wood",
      category: "Heating & Dust",
      priority: "high",
      title: "Minimize wood/coal stove emissions & test CO",
      action:
        "Use only dry seasoned wood (never trash or painted wood), ensure chimney flues draw cleanly, install a battery-backed carbon monoxide alarm, and rely on electric heating during smog alerts if available.",
      rationale:
        "Solid-fuel heating both worsens neighborhood winter smog and leaks PM2.5 and CO indoors during reloading.",
    });
  } else {
    cards.push({
      id: "dust-wet-clean",
      category: "Heating & Dust",
      priority: context.sensitiveGroupPresent ? "high" : "standard",
      title: "Wet-mop dust instead of dry sweeping",
      action:
        "Use a damp microfiber cloth and wet mop on hard floors, leave outdoor shoes at the entrance, and avoid burning candles or incense indoors.",
      rationale: context.sensitiveGroupPresent
        ? "Dry sweeping resuspends settled soot and allergens that trigger asthma and irritation in sensitive household members."
        : "Combustion candles/incense and dry dusting rapidly elevate indoor PM2.5 when windows are shut.",
    });
  }

  return cards;
}
