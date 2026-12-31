import { isValidCoordinate } from "./geoService.js";

export function normalizeElevation(raw, sourceUrl = "/data/processed/elevation/pilot-locations.json") {
  const values = Array.isArray(raw?.elevation) ? raw.elevation.filter(value => value != null).map(Number).filter(Number.isFinite) : [];
  return { values, unit: "m", dataType: "geographic context", sourceUrl, available: values.length > 0, warning: values.length ? null : "No elevation observations available" };
}

export function normalizeModeledDischarge(raw, sourceUrl) {
  const times = raw?.daily?.time; const values = raw?.daily?.river_discharge; const unit = raw?.daily_units?.river_discharge;
  if (!Array.isArray(times) || !Array.isArray(values) || times.length !== values.length || !String(unit).includes("m")) return { data: [], status: "unavailable", reason: "Missing compatible modeled discharge series or units" };
  const data = times.map((timestamp, i) => ({ timestamp: new Date(timestamp).toISOString(), dischargeM3s: Number(values[i]), dataType: "modelled forecast", sourceUrl, unit: "m3/s" })).filter(row => Number.isFinite(row.dischargeM3s));
  return { data, status: data.length ? "ready" : "unavailable", sourceUrl, warning: "Modeled discharge is not an observed river level or official warning" };
}

export function validateEnvironmentalPoint(position) { return isValidCoordinate(position); }
