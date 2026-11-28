import type { GeoLocation } from "./types";

export const PRESET_LOCATIONS: readonly GeoLocation[] = [
  {
    name: "Lalpur, Ranchi",
    admin1: "Jharkhand",
    country: "India",
    latitude: 23.3718,
    longitude: 85.3409,
    timezone: "Asia/Kolkata",
    source: "preset",
  },
  {
    name: "New Delhi",
    admin1: "Delhi",
    country: "India",
    latitude: 28.6139,
    longitude: 77.209,
    timezone: "Asia/Kolkata",
    source: "preset",
  },
  {
    name: "Lahore",
    admin1: "Punjab",
    country: "Pakistan",
    latitude: 31.5497,
    longitude: 74.3436,
    timezone: "Asia/Karachi",
    source: "preset",
  },
  {
    name: "Milan",
    admin1: "Lombardy",
    country: "Italy",
    latitude: 45.4642,
    longitude: 9.19,
    timezone: "Europe/Rome",
    source: "preset",
  },
  {
    name: "London",
    admin1: "England",
    country: "United Kingdom",
    latitude: 51.5074,
    longitude: -0.1278,
    timezone: "Europe/London",
    source: "preset",
  },
  {
    name: "Salt Lake City",
    admin1: "Utah",
    country: "United States",
    latitude: 40.7608,
    longitude: -111.891,
    timezone: "America/Denver",
    source: "preset",
  },
];

export const DEFAULT_LOCATION: GeoLocation = PRESET_LOCATIONS[0];
