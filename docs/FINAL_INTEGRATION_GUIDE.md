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

## Active frontend

`useWorkspaceIntegration` loads roads, ADM2 boundaries and the 2020 population envelope through `integrationService.js`. The generic processed loader uses an ADM3 array for its population key. These are different contracts. Render missing measurements as unavailable.

`ReliefMap.jsx` loads nationalLocations and pilotFacilities separately through the geographic service. A search selection moves the marker. The fixed pilot route has independent endpoints. When the workspace supplies no route request, the map calculates the pilot example using A*.

## Repeatable route test

Run `npm test`. The deployment tests compare Dijkstra and A* from [25.0714052, 91.3992214] to [25.0749511, 91.4109967]. Blocking OSM way 583275402 changes the route from about 1.54 km to 1.61 km. Blocking all edges produces an unreachable result. These are simulated planning constraints.

## Packaging

Vite copies tracked files under `public/data/processed/` into `dist/data/processed/`. Raw downloads and the Python environment are unnecessary for the web build. See [data sources](DATA_SOURCES.md) and the [field guide](https://reliefsync-taupe.vercel.app/docs/).
