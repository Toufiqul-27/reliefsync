# Final integration guide

This guide documents the adapter contract consumed by the judge-facing frontend. The frontend calls the adapter through its integration service; backend/data owners can provide the same normalized inputs without importing `App.jsx` or any frontend component.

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

The frontend loads the three packaged assets independently through `src/services/integrationService.js`, then calls the adapter with the current normalized workspace. A failed asset is reported as unavailable without preventing the other assets or inventory-only distribution from loading. The workspace snapshot is recalculated when its inputs change; simulation creates a separate snapshot from a cloned scenario.

Bind map features to `routing.data.primary.geometry` only when `routing.status === "ready"` and the route result has status `"ok"` and valid LineString coordinates; list alternatives and scenario routes separately. If no `routeRequest` is supplied, routing remains unavailable and the map does not draw connector paths. Mark route distances and durations as planning estimates. Use `allocation.data.remainingStock` and `distribution.data.shipments` to show conservation and reserved transport trips (`reservedTrips`); `distribution.data.shipments.partner` identifies the transport organization in a cross-organization recommendation.

Display the `disclosures` object and each item in `sources`. Real geographic data must retain OpenStreetMap attribution. Population values are estimates, rainfall/risk outputs are modelled forecasts or screening, and route-blockage scenarios are synthetic. Never label them as measured truth or official warnings.

The current Supabase demo fetches and normalizes organizations, villages, resources, needs, and allocations only. It does not provide a route request, route scenarios, live road status, risk observations, mission transactions, or dispatch confirmations. To enable actual route geometry, pass `routeRequest` with origin and destination `[latitude, longitude]` coordinates; optional `blockedSegments` must contain processed OSM way IDs or directed edge IDs. To display alternate blockage outcomes, pass `routeScenarios` with scenario names and `blockedSegments`. A village road-access change in the simulator alone is not a GIS road blockage.

The Admin and Moderator panels are visible demonstration views, not secured staff tools. Admin summaries are read-only and use the active workspace and adapter outputs. Moderator decisions are saved only in the browser draft as review status/history; partnership requests remain local. There is no reservation, permission enforcement, or dispatch API. Do not treat the demo's connection indicator or local edits as production authentication or backend authorization.

## Deployment and fallback

`deploymentDataset` points to source-attributed assets packaged under `public/data/processed/`: a bounded Sylhet OSM road pilot, two geoBoundaries ADM2 features, and WorldPop 2020 estimates. These assets are tracked, so a clean checkout can serve them without local raw datasets. If a consumer cannot load an asset, omit that input and keep the adapter's section unavailable; do not substitute invented geometry, population, or routes. Inventory-only planning remains usable without the geographic inputs.
