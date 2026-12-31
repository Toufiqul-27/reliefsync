import { defaultCache } from "./cacheService.js";
import { isValidCoordinate } from "./geoService.js";

const endpoint = "https://api.open-meteo.com/v1/forecast";
const timeoutError = () => new Error("Weather request timed out");

export function normalizeWeatherResponse(raw, { latitude, longitude }) {
  if (!raw || !raw.hourly || !Array.isArray(raw.hourly.time) || !Array.isArray(raw.hourly.precipitation) ||
      raw.hourly.time.length !== raw.hourly.precipitation.length || raw.hourly_units?.precipitation !== "mm")
    throw new Error("Invalid Open-Meteo response or precipitation unit");
  const rainfall = raw.hourly.time.map((time, i) => ({ timestamp: new Date(time).toISOString(), precipitationMm: raw.hourly.precipitation[i] == null ? null : Number(raw.hourly.precipitation[i]), dataType: "forecast" }));
  if (rainfall.some((r) => r.precipitationMm !== null && !Number.isFinite(r.precipitationMm))) throw new Error("Invalid rainfall measurement");
  return { source: "Open-Meteo", sourceUrl: endpoint, dataType: "forecast", latitude, longitude, unit: "mm", rainfall };
}

export async function fetchRainfallForecast({ latitude, longitude, fetchImpl = globalThis.fetch, timeoutMs = 10000, cache = defaultCache, cacheTtlMs = 15 * 60 * 1000 } = {}) {
  if (!isValidCoordinate([latitude, longitude])) throw new Error("Invalid geographic coordinates");
  const key = `open-meteo:${latitude}:${longitude}`;
  const cached = cache.get(key);
  const url = new URL(endpoint); url.search = new URLSearchParams({ latitude, longitude, hourly: "precipitation", precipitation_unit: "mm", timezone: "Asia/Dhaka" });
  const controller = new AbortController(); const timer = setTimeout(() => controller.abort(timeoutError()), timeoutMs);
  try {
    const response = await fetchImpl(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Open-Meteo returned HTTP ${response.status}`);
    const value = normalizeWeatherResponse(await response.json(), { latitude, longitude });
    cache.set(key, value); return { ...value, freshness: "fresh", stale: false };
  } catch (error) {
    if (cached && cached.ageMs <= cacheTtlMs * 4) return { ...cached.value, freshness: "stale", stale: true, staleAgeMs: cached.ageMs, warning: error.message };
    throw error.name === "AbortError" ? timeoutError() : error;
  } finally { clearTimeout(timer); }
}
