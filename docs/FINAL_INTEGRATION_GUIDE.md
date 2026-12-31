# Final backend integration guide

This guide is the contract for the separately developed frontend. It requires no imports from `App.jsx` or any frontend component.

## Import

```js
import { createIntegrationSnapshot } from "./core/integrationAdapter.js";
import { deploymentDataset } from "./data/deploymentDataset.js";
import { createProcessedDataLoader } from "./services/processedDataLoader.js";
```

Signature: `createIntegrationSnapshot(input?: IntegrationInput): IntegrationSnapshot`.

Dataset loading: `createProcessedDataLoader({ fetchImpl?, assets? })` returns `{ load(kind): Promise<DatasetResult>, clear(kind?) }`. `kind` is `"roads" | "boundaries" | "population"`; `DatasetResult` is `{ status: "ready", data, url }` or `{ status: "unavailable", data: null, reason, url? }`. Loading is lazy and cached per asset. Roads normalize to processed ways; boundaries must be a GeoJSON `FeatureCollection`; population must be an array of estimates.

`IntegrationInput` is `{ roads?, routing?, routeRequest?, alternativeCount?, routeScenarios?, riskInput?, riskOptions?, allocationInput?, strategy?, distributionInput?, resources?, organizations?, villages?, sources?, dataQuality?, generatedAt? }`. `roads` are processed Overpass ways (`id`, `nodes`, `geometry: [{lat,lon}]`, `tags`). `routeRequest` is `{ origin: [lat,lon], destination: [lat,lon], algorithm?: "astar"|"dijkstra", blockedSegments?: string[], maxSnapDistanceKm?: number }`. A scenario is a route-request partial, for example `{ name: "bridge-blocked", blockedSegments: ["way-id"] }`.

## Output schema

The result is `{ schemaVersion, generatedAt, dataQuality, disclosures, routing, risk, allocation, distribution, resources, organizations, villages, sources }`.

Each computed section is `{ status: "ready", data }` or `{ status: "unavailable", data: null, reason }`. This makes loading/error/missing-data states explicit: show a loading state before the call, render `data` only for `ready`, and show `reason` with a non-zero fallback instead of inventing zeros.

`routing.data` is `{ primary, alternatives, scenarios }`; route results include `status`, `geometry` (GeoJSON LineString), `totalDistanceKm`, `estimatedDurationMinutes`, `edgeIds`, and planning assumptions. `risk.data` is the existing `screenFloodRisk` result with `classification`, `indicators`, `dataQuality`, sources, timestamps and limitations. `allocation.data` is the existing `allocateResources` result with `allocations`, `needs`, and `remainingStock`. `distribution.data` is the existing `planDistribution` result with `recommendations`, `shipments`, `released`, `unresolved`, and `remainingStock`.

## Frontend instructions

Call the adapter in a service/effect owned by the integration layer and keep the returned object immutable. Bind map features to `routing.data.primary.geometry` only when `routing.status === "ready"`; list `alternatives` and scenario routes separately. Mark route distances and durations as planning estimates. Use `allocation.data.remainingStock` and `distribution.data.shipments` to show conservation and reserved transport trips (`reservedTrips`); `distribution.data.shipments.partner` identifies cross-organization recommendations.

Display the `disclosures` object and each item in `sources`. Real geographic data must retain OpenStreetMap attribution. Population values are estimates, rainfall/risk outputs are modelled forecasts or screening, and route-blockage scenarios are synthetic. Never label them as measured truth or official warnings.

Example:

```js
const loader = createProcessedDataLoader();
const roads = await loader.load("roads");
const snapshot = createIntegrationSnapshot(roads.status === "ready" ? {
  roads: roads.data,
  routeRequest: { origin: [25.07, 91.40], destination: [25.12, 91.34], algorithm: "astar", blockedSegments: [] },
  routeScenarios: [{ name: "blocked-road", blockedSegments: ["way-id"] }],
} : {});
```

Verified package smoke test (2026-12-31): roads 2,764 ways / graph 35,926 nodes / 73,032 edges / 81 components; ADM2 boundaries 2 GeoJSON features; ADM3 population 35 estimates. The selected real-road Dijkstra and A* requests both returned `ok`. Blocking edge `236400556:2444313876:2444313877` returned `no-route`; `alternatives` was empty because this component has no remaining path. This is a reproducible planning result, not a claim about current road conditions.

## Deployment and fallback

`deploymentDataset` is tracked and contains source-attributed asset URLs. Large processed assets are optional and ignored by Git. If an optional asset is unavailable, pass an empty array or omit that input: the adapter returns an unavailable section while inventory-only planning remains usable. A clean checkout therefore does not require ignored local datasets to load or test the application.

The packaged files are UTF-8 JSON/GeoJSON and carry source metadata through `deploymentDataset`: OpenStreetMap contributors (ODbL attribution), WorldPop estimates, and Open-Meteo forecast attribution. Do not redistribute raw source archives, credentials, or generated build output.
