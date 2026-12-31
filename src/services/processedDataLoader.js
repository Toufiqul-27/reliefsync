import { roadsFromOverpassDocument } from "../core/processedDatasetAdapter.js";

export const packagedAssets = {
  roads: "/data/processed/osm/roads-pilot.json",
  boundaries: "/data/processed/boundaries/adm2-pilot.geojson",
  population: "/data/processed/population/adm3-1km-estimates.json",
};

const json = async (url, fetchImpl) => {
  const response = await fetchImpl(url);
  if (!response.ok) throw new Error(`Dataset returned HTTP ${response.status}: ${url}`);
  const text = typeof response.text === "function" ? await response.text() : JSON.stringify(await response.json());
  const clean = text.replace(/^\uFEFF/, "").trim();
  if (clean.startsWith("<")) throw new Error(`Dataset returned HTML instead of JSON: ${url}`);
  try { return JSON.parse(clean); } catch (error) { throw new Error(`Dataset is not valid UTF-8 JSON: ${url}`, { cause: error }); }
};

function normalize(kind, value) {
  if (kind === "roads") {
    const roads = roadsFromOverpassDocument(value);
    if (!roads.length) throw new Error("Road dataset contains no usable ways");
    return roads;
  }
  if (kind === "boundaries" && value?.type !== "FeatureCollection") throw new Error("Boundary dataset must be a GeoJSON FeatureCollection");
  if (kind === "population" && (!Array.isArray(value) || value.some(row => !row?.id || !Number.isFinite(Number(row.populationEstimate))))) throw new Error("Population dataset must contain numeric estimates with IDs");
  return value;
}

/** Lazy, fail-closed loader: one asset is fetched only when requested. */
export function createProcessedDataLoader({ fetchImpl = globalThis.fetch, assets = packagedAssets } = {}) {
  const cache = new Map();
  return {
    async load(kind) {
      if (!assets[kind]) return { status: "unavailable", data: null, reason: `Unknown dataset: ${kind}` };
      if (!cache.has(kind)) cache.set(kind, json(assets[kind], fetchImpl).then(value => normalize(kind, value)));
      try { return { status: "ready", data: await cache.get(kind), url: assets[kind] }; }
      catch (error) { cache.delete(kind); return { status: "unavailable", data: null, reason: error.message, url: assets[kind] }; }
    },
    clear(kind) { if (kind) cache.delete(kind); else cache.clear(); },
  };
}
