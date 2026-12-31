import { isValidCoordinate } from "./geoService.js";

export function normalizeFloodStations(raw, sourceUrl) {
  if (!Array.isArray(raw)) throw new Error("Invalid flood station response");
  return raw.map((row) => {
    const position = [Number(row.latitude), Number(row.longitude)];
    if (!isValidCoordinate(position)) throw new Error("Invalid flood station coordinates");
    return { id: String(row.id ?? row.stationId), name: String(row.name ?? row.stationName), position,
      river: row.river ?? null, waterLevelM: row.waterLevelM == null ? null : Number(row.waterLevelM),
      dangerLevelM: row.dangerLevelM == null ? null : Number(row.dangerLevelM), observedAt: row.observedAt ? new Date(row.observedAt).toISOString() : null,
      dataType: "observation", sourceUrl };
  });
}

export async function fetchFloodStations({ endpoint, fetchImpl = globalThis.fetch, timeoutMs = 10000 } = {}) {
  if (!endpoint) throw new Error("No verified FFWC endpoint configured");
  const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), timeoutMs);
  try { const response = await fetchImpl(endpoint, { signal: controller.signal }); if (!response.ok) throw new Error(`FFWC returned HTTP ${response.status}`); return { stations: normalizeFloodStations(await response.json(), endpoint), dataType: "observation", sourceUrl: endpoint }; }
  catch (error) { if (error.name === "AbortError") throw new Error("Flood request timed out", { cause: error }); throw error; }
  finally { clearTimeout(timer); }
}
