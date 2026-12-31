import { createProcessedDataLoader, packagedAssets } from "./processedDataLoader.js";
import { isValidCoordinate } from "./geoService.js";
import { haversineKm } from "../core/spatialIndex.js";

export const geographicAssets = { ...packagedAssets,
  locations: "/data/processed/osm/locations-pilot.json", hospitals: "/data/processed/osm/hospitals-pilot.json", rivers: "/data/processed/osm/rivers-pilot.json", shelters: "/data/processed/osm/shelters-pilot.json", climate: "/data/processed/climate/historical.json", adm1: "/data/processed/boundaries/adm1-pilot.geojson", adm3: "/data/processed/boundaries/adm3-pilot.geojson", population100m: "/data/processed/population/adm2-100m-estimates.json", population1km: "/data/processed/population/adm2-1km-estimates.json", agesex: "/data/processed/population/adm2-agesex-estimates.json", nationalLocations: "/data/processed/geofabrik/bangladesh-location-index.json", pilotFacilities: "/data/processed/geofabrik/pilot-facilities.json", pilotWaterways: "/data/processed/geofabrik/pilot-waterways.json", pilotTransport: "/data/processed/geofabrik/pilot-transport.json" };

const records = value => (value?.elements || value?.features || value || []).map(item => {
  const tags = item.tags || item.properties || {};
  const point = item.position || (item.lat != null ? [item.lat, item.lon] : item.center ? [item.center.lat, item.center.lon] : null);
  return { id: String(item.id), name: tags["name:en"] || tags.name || item.name || String(item.id), nameBn: tags["name:bn"] || null, position: isValidCoordinate(point) ? point : null, tags };
}).filter(item => item.position);

export function searchLocations(items, query) { const q = String(query || "").trim().toLocaleLowerCase(); if (!q) return []; return items.filter(item => [item.name, item.nameBn, item.tags?.name, item.adm3?.name, item.adm2?.name, item.adm1?.name].filter(Boolean).some(value => String(value).normalize().toLocaleLowerCase().includes(q))); }
export function filterByBounds(items, bounds) { if (!bounds) return items; return items.filter(item => item.position && item.position[0] >= bounds.minLatitude && item.position[0] <= bounds.maxLatitude && item.position[1] >= bounds.minLongitude && item.position[1] <= bounds.maxLongitude); }
export function nearestFacilities(items, position, limit = 5) { if (!isValidCoordinate(position)) return []; return items.filter(item => item.position).map(item => ({ ...item, distanceKm: haversineKm(position, item.position) })).sort((a, b) => a.distanceKm - b.distanceKm).slice(0, limit); }
export function summarizePopulation(rows, ageSexRows = []) { const values = (rows || []).filter(row => Number.isFinite(Number(row.populationEstimate))); const ages = ageSexRows.find(row => row.id === values[0]?.id) || ageSexRows[0]; return { areas: values.length, estimatedPopulation: values.reduce((sum, row) => sum + Number(row.populationEstimate), 0), childrenUnder5: ages?.childrenUnder5 ?? null, adults65Plus: ages?.adults65Plus ?? null, dataType: "estimated population", demandConversion: "disabled" }; }

export function createGeographicDataService(options = {}) { const loader = createProcessedDataLoader({ ...options, assets: { ...geographicAssets, ...(options.assets || {}) } }); return { load: loader.load, clear: loader.clear, searchLocations, filterByBounds, nearestFacilities, summarizePopulation, records, searchNational: async query => { const result = await loader.load("nationalLocations"); return result.status === "ready" ? searchLocations(result.data.records || [], query) : []; } }; }
