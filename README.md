# AirAware AI — Breathe smarter. Live better.

**AirAware AI** is an urban air quality assistant built for the **Build with AI PromptWars Challenge 06: Build an Urban Air Quality Assistant**. It helps families and communities navigate severe winter smog with transparent air-quality forecasts, outdoor activity windows, indoor air-quality coaching, and grounded Gemini AI guidance.

## Features

1. **Live Air Quality Overview (`/`)**: Current AQI with explicit scale labeling (`US AQI` 0–500 or `European AQI` 0–100+), live scale spectrum gauge, surface weather dispersion context (temperature, wind speed, humidity), health & sensitive-group interpretation, and interactive cards for all 6 pollutants (**PM₂.₅, PM₁₀, NO₂, SO₂, O₃, CO**) benchmarked against WHO guidelines.
2. **24-Hour & 5-Day Forecast (`/forecast`)**: Interactive Recharts hourly trajectory (toggleable between active AQI scale and PM₂.₅ with threshold reference lines) plus a 5-day daily range outlook.
3. **Daily Air Action Planner (`/planner`)**: Identifies the cleanest 2-hour daytime outdoor window and peak smog hour from actual forecast data, paired with low-emission transport and routine tips.
4. **Indoor Air Coach (`/indoor`)**: Context-sensitive recommendations for ventilation timing, HEPA/MERV-13 filtration, dust control, and cooking-smoke reduction tailored to household fuel and sensitivity context (persisted locally).
5. **Floating Grounded Gemini AI Assistant**: Persistent bottom-right floating copilot using `@google/genai` (`gemini-3.8-flash` with automatic fallback to `gemini-3.1-flash-lite` and `gemini-3-flash-preview`), grounded strictly in the selected location's live Open-Meteo readings, weather, and forecast—never inventing numbers, never claiming to measure air directly, and including a clear medical/emergency disclaimer.
6. **Science & Community Impact (`/impact`)**: Plain-language explanation of winter temperature inversions, active AQI scale tiers, all 6 pollutants, and community-level actions.

## Tech Stack

- **Framework:** Next.js App Router (multi-page shell), TypeScript, Tailwind CSS
- **AI SDK & Model:** Official `@google/genai` JavaScript SDK using free-tier eligible Flash models (`gemini-3.8-flash` with resilient fallback) via server-side API route
- **Air Quality, Weather & Geocoding:** Open-Meteo Air Quality API, Open-Meteo Weather API & Open-Meteo Geocoding API (plus optional browser geolocation)
- **Charts & Icons:** Recharts, Lucide React
- **Validation & Testing:** Zod, Node.js native test runner (`node:test`)

## Local Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and add your server-only Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey):

```bash
cp .env.example .env.local
```

```env
GEMINI_API_KEY=your_gemini_api_key_here
# Optional override:
# GEMINI_MODEL=gemini-3.8-flash
```

> **Security note:** Never expose `GEMINI_API_KEY` with a `NEXT_PUBLIC_` prefix. `.env.local` is gitignored.

### 3. Run development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 4. Run tests, typecheck, lint & production build

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

## API Sources, Attribution & Limitations

- **Air Quality Forecast:** [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api), incorporating data from the **Copernicus Atmosphere Monitoring Service (CAMS)** under **CC BY 4.0**.
- **Weather Context & Location Search:** [Open-Meteo Weather API](https://open-meteo.com/en/docs) and [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api).
- **Model Resolution & Limitations:**
  - CAMS European domain covers Europe at ~0.1° (~11 km) hourly resolution.
  - CAMS Global domain covers the rest of the world at ~0.4° (~45 km) 3-hourly resolution interpolated to hourly.
  - Forecast values represent regional atmospheric grid estimates and can differ from localized street-level ground monitoring stations.
- **Scale Separation:** AirAware AI keeps **US AQI** (0–500 EPA tiers) and **European AQI** (0–100+ EEA tiers) strictly separate and never converts or mixes them.
- **Medical Disclaimer:** Guidance is informational only and does not constitute medical diagnosis or treatment. Seek urgent medical attention for severe respiratory distress or chest pain.

## Deploying on Vercel

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in [Vercel](https://vercel.com/).
3. Add `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) under **Project Settings → Environment Variables**.
4. Deploy. No database or authentication is required.
