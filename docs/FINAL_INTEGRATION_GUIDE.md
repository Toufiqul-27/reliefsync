# Final backend integration guide

This guide is the contract for the separately developed frontend. It requires no imports from `App.jsx` or any frontend component.

## Import

```js
import { createIntegrationSnapshot } from "./core/integrationAdapter.js";
import { deploymentDataset } from "./data/deploymentDataset.js";
```

Signature: `createIntegrationSnapshot(input?: IntegrationInput): IntegrationSnapshot`.

`IntegrationInput` is `{ roads?, routing?, routeRequest?, alternativeCount?, routeScenarios?, riskInput?, riskOptions?, allocationInput?, strategy?, distributionInput?, resources?, organizations?, villages?, sources?, dataQuality?, generatedAt? }`. `roads` are processed Overpass ways (`id`, `nodes`, `geometry: [{lat,lon}]`, `tags`). `routeRequest` is `{ origin: [lat,lon], destination: [lat,lon], algorithm?: "astar"|"dijkstra", blockedSegments?: string[], maxSnapDistanceKm?: number }`. A scenario is a route-request partial, for example `{ name: "bridge-blocked", blockedSegments: ["way-id"] }`.

## Output schema

The result is `{ schemaVersion, generatedAt, dataQuality, disclosures, routing, risk, allocation, distribution, resources, organizations, villages, sources }`.

Each computed section is `{ status: "ready", data }` or `{ status: "unavailable", data: null, reason }`. This makes loading/error/missing-data states explicit: show a loading state before the call, render `data` only for `ready`, and show `reason` with a non-zero fallback instead of inventing zeros.

`routing.data` is `{ primary, alternatives, scenarios }`; route results include `status`, `geometry` (GeoJSON LineString), `totalDistanceKm`, `estimatedDurationMinutes`, `edgeIds`, and planning assumptions. `risk.data` is the existing `screenFloodRisk` result with `classification`, `indicators`, `dataQuality`, sources, timestamps and limitations. `allocation.data` is the existing `allocateResources` result with `allocations`, `needs`, and `remainingStock`. `distribution.data` is the existing `planDistribution` result with `recommendations`, `shipments`, `released`, `unresolved`, and `remainingStock`.

## Frontend instructions

Call the adapter in a service/effect owned by the integration layer and keep the returned object immutable. Bind map features to `routing.data.primary.geometry` only when `routing.status === "ready"`; list `alternatives` and scenario routes separately. Mark route distances and durations as planning estimates. Use `allocation.data.remainingStock` and `distribution.data.shipments` to show conservation and reserved transport trips (`reservedTrips`); `distribution.data.shipments.partner` identifies cross-organization recommendations.

Display the `disclosures` object and each item in `sources`. Real geographic data must retain OpenStreetMap attribution. Population values are estimates, rainfall/risk outputs are modelled forecasts or screening, and route-blockage scenarios are synthetic. Never label them as measured truth or official warnings.

## Deployment and fallback

`deploymentDataset` points to source-attributed assets packaged under `public/data/processed/`: a bounded Sylhet OSM road pilot, two geoBoundaries ADM2 features, and WorldPop 2020 estimates. These assets are tracked, so a clean checkout can serve them without local raw datasets. If a consumer cannot load an asset, omit that input and keep the adapter's section unavailable; do not substitute invented geometry, population, or routes. Inventory-only planning remains usable without the geographic inputs.
