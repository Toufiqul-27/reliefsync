import { createIntegrationSnapshot } from "../core/integrationAdapter.js";
import { roadsFromOverpassDocument } from "../core/processedDatasetAdapter.js";
import { deploymentDataset } from "../data/deploymentDataset.js";

const parsers = {
  roads(document) {
    const ways = roadsFromOverpassDocument(document);
    if (!ways.length) throw new Error("Road asset contains no usable ways.");
    return { ways, metadata: document.metadata || { attribution: deploymentDataset.sources[0].attribution } };
  },
  boundaries(document) {
    if (document.type !== "FeatureCollection" || !Array.isArray(document.features)) {
      throw new Error("Boundary asset is not a GeoJSON FeatureCollection.");
    }
    return { ...document, metadata: document.metadata || deploymentDataset.sources[1] };
  },
  population(document) {
    if (!Array.isArray(document.estimates)) {
      throw new Error("Population asset has no estimates array.");
    }
    return document;
  },
};

async function fetchAsset(key, fetchImpl, signal) {
  const asset = deploymentDataset.assets[key];
  const response = await fetchImpl(asset.path, { signal });
  if (!response.ok) {
    throw new Error(`${key} asset returned HTTP ${response.status}`);
  }
  const document = await response.json();
  return parsers[key] ? parsers[key](document) : document;
}

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

export async function loadDeploymentAssets({
  fetchImpl = globalThis.fetch,
  signal,
} = {}) {
  const keys = Object.keys(deploymentDataset.assets);
  const results = await Promise.allSettled(
    keys.map((key) => fetchAsset(key, fetchImpl, signal)),
  );
  return Object.fromEntries(
    results.map((result, index) => [
      keys[index],
      result.status === "fulfilled"
        ? { status: "ready", data: result.value, reason: null }
        : { status: "unavailable", data: null, reason: errorMessage(result.reason) },
    ]),
  );
}

export function createWorkspaceSnapshot(data, assets) {
  const roads =
    assets.roads.status === "ready" ? assets.roads.data.ways : [];
  const completeAssets = Object.values(assets).every(
    (asset) => asset.status === "ready",
  );
  return createIntegrationSnapshot({
    roads,
    routeRequest: data.routeRequest,
    routeScenarios: data.routeScenarios,
    alternativeCount: data.alternativeCount,
    riskInput: data.riskInput,
    riskOptions: data.riskOptions,
    allocationInput: {
      inventory: data.inventory || [],
      needs: data.needs || [],
      organizations: data.organizations || [],
    },
    strategy: data.allocationStrategy,
    distributionInput: data,
    resources: data.inventory || [],
    organizations: data.organizations || [],
    villages: data.villages || [],
    sources: [...deploymentDataset.sources, ...(data.sources || [])],
    dataQuality: completeAssets
      ? "Packaged GIS loaded; workspace records may be synthetic."
      : "Partial data; one or more packaged assets are unavailable.",
  });
}
