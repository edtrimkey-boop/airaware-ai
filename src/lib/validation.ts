import { z } from "zod";

export const coordinatesQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  name: z.string().trim().min(1).max(120).optional(),
  country: z.string().trim().max(100).optional(),
  admin1: z.string().trim().max(100).optional(),
  source: z.enum(["search", "geolocation", "preset"]).optional(),
});

export const geocodeQuerySchema = z.object({
  q: z.string().trim().min(2, "Enter at least 2 characters to search.").max(100),
});

const nullableNum = z.number().finite().nullable();

const hourlyPointSchema = z.object({
  time: z.string().min(10).max(32),
  usAqi: nullableNum,
  europeanAqi: nullableNum,
  pm2_5: nullableNum,
  pm10: nullableNum,
  ozone: nullableNum,
  nitrogen_dioxide: nullableNum,
  sulphur_dioxide: nullableNum,
  carbon_monoxide: nullableNum,
});

const dailyPointSchema = z.object({
  date: z.string().min(8).max(16),
  label: z.string().max(40),
  usAqiMin: nullableNum,
  usAqiMax: nullableNum,
  usAqiAvg: nullableNum,
  europeanAqiMin: nullableNum,
  europeanAqiMax: nullableNum,
  europeanAqiAvg: nullableNum,
  pm25Max: nullableNum,
  pm25Avg: nullableNum,
  dominantBandLabel: z.string().max(40),
});

export const assistantRequestSchema = z.object({
  question: z
    .string()
    .trim()
    .min(2, "Please enter a question for the AirAware Assistant.")
    .max(800, "Please keep questions under 800 characters."),
  scale: z.enum(["us_aqi", "european_aqi"]),
  location: z.object({
    name: z.string().min(1).max(120),
    country: z.string().max(100).optional(),
    admin1: z.string().max(100).optional(),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    timezone: z.string().max(80).optional(),
    source: z.enum(["search", "geolocation", "preset"]),
  }),
  summary: z.object({
    location: z.object({
      name: z.string().min(1).max(120),
      country: z.string().max(100).optional(),
      admin1: z.string().max(100).optional(),
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
      timezone: z.string().max(80).optional(),
      source: z.enum(["search", "geolocation", "preset"]),
    }),
    fetchedAt: z.string().max(64),
    timezone: z.string().max(80),
    timezoneAbbreviation: z.string().max(24),
    utcOffsetSeconds: z.number().finite(),
    modelResolutionNote: z.string().max(400),
    attribution: z.string().max(400),
    current: hourlyPointSchema.nullable(),
    currentIndex: z.number().int().min(-1),
    hourlyNext24: z.array(hourlyPointSchema).max(24),
    dailyOverview: z.array(dailyPointSchema).max(7),
    pollutantUnits: z.object({
      pm2_5: z.string().max(24),
      pm10: z.string().max(24),
      ozone: z.string().max(24),
      nitrogen_dioxide: z.string().max(24),
      sulphur_dioxide: z.string().max(24),
      carbon_monoxide: z.string().max(24),
    }),
    dataGaps: z.array(z.string().max(200)).max(20),
    weather: z
      .object({
        temperatureC: nullableNum,
        windSpeedKmh: nullableNum,
        humidityPct: nullableNum,
      })
      .nullable()
      .optional(),
  }),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1).max(1500),
      })
    )
    .max(8)
    .optional(),
  stream: z.boolean().optional(),
});
