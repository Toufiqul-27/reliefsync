# Advanced frontend handoff

This local branch extends the preliminary demo from main commit de7060c. Run npm ci, npm run dev and open the URL Vite prints. The default workspace uses the existing bundled or read-only Supabase demo. The operations overview, disaster map, simulation and mission review are available in the main navigation. The existing dashboard, record editors, printable report and browser drafts remain accessible.

## Connecting the data owners' work

App.jsx owns hash navigation, read-only source selection, draft persistence and the workspace integration-hook lifecycle. `integrationService.js` loads packaged assets independently and creates a snapshot from normalized workspace records. Simulation.jsx recomputes a separate snapshot from its cloned scenario. Connect additional observations at the normalized workspace boundary after fetchDemo resolves. Supply timestamps from the source. Draft edit times and observation times have different meanings.

| Concept | Contract used by the frontend |
| --- | --- |
| Village or organization | Existing name and position in latitude, longitude order. The map also accepts numeric latitude and longitude. District and upazila are optional. Village access currently comes from roadStatus and need.access. Organization location uses place, capability uses transportType, and type and status are optional. |
| Inventory and needs | Keep id, owner (display name), type and qty. Needs include allocated, urgency, access and optional sources with owner, quantity and status. Resolve incoming organization/village IDs to existing names for the engine. Resource quantities are whole units by category. Editing an existing inventory row to zero records exhausted stock. |
| Plan | Existing recommendations, released, shipments, unresolved and remainingStock. The engine supports priority-first allocation only. A proposed reservedTrips value belongs to the projection. |
| River monitoring | Optional riverStations with name, coordinates, river, waterLevel, dangerLevel, unit, observedAt, source and optional chronological history of observedAt/waterLevel pairs in the same unit. Supply a common datum for comparing levels. |
| Routing | Optional routes with id, originId, destinationId, GeoJSON LineString in longitude, latitude order, transportMode and status. Split mixed-mode or blocked paths into separate identified segments. Set verified only for verified geometry. Supply distanceKm, durationMinutes and costLabel only when calculated. Additional routes between the same endpoints can represent alternatives via status. |
| Administrative boundaries | Optional boundaries as valid GeoJSON Polygon/MultiPolygon features or FeatureCollection. |
| Mission records | Optional missions with id, supplierId, transportProviderId, villageId, resourceType, quantity, status and createdAt. Supply history entries as status/time pairs. These records are read-only. Local requests retain the existing requests field and support legacy string IDs. New local reviews store snapshots, dates and history. |
| Provenance | Supply updatedAt and source at observation/location level and updatedAt for the source dataset. Missing values display as unavailable. |

The frontend now consumes the deployment catalog below through an integration service. It loads roads, boundaries and population independently, shows per-asset loading/unavailable states, and passes packaged roads plus current workspace data into the adapter. The map displays packaged OSM roads and boundaries and draws route geometry only from an available adapter route result. No route request is currently supplied by the Supabase demo, so the deployed demo correctly reports routing unavailable; it does not draw connector paths. Local route results, when supplied, remain planning estimates, not backend-verified routes.

No station series, live routing service, risk observations, mission transaction API, dispatch confirmation or permission-enforcement API is configured. Existing synthetic village road access and local access changes remain distinct from the packaged GIS data and do not identify OSM ways. Partnership suggestions and request/review actions are demonstration-only browser state, not backend reservations or dispatch. The demo connection indicator and local UI must not be presented as production authentication or authorization. The backend/data owners need to supply the normalized `routeRequest` (`origin`/`destination` as `[latitude, longitude]`), optional named `routeScenarios` with OSM way or directed edge IDs in `blockedSegments`, and any supported risk/mission/dispatch records through the contracts in `docs/FINAL_INTEGRATION_GUIDE.md`.

## Frontend adapter integration

The app loads the packaged GIS assets through `src/services/integrationService.js` and memoizes the adapter snapshot at the workspace boundary. Dashboard population indicators consume the WorldPop asset; the map consumes the road and boundary assets; Optimization, Dashboard and Partnerships consume the adapter distribution; the simulator recomputes an isolated snapshot for scenario changes. Missing assets and route requests remain explicitly unavailable. Route distances are labeled as planning estimates, closures in local simulation are labeled synthetic/unverified, and local partnership requests do not reserve or dispatch resources. Admin and Moderator panels are visible in navigation as demo-only views; they do not enforce roles or production permissions.

## Demo Admin and Moderator panels

The Admin panel reads organization and inventory summaries, per-village demand/allocation/shortage, category-wise coverage, calculated partnership suggestions, recorded request/mission status, active data source, packaged asset availability, and source attribution from current application state. It is read-only and does not sum unlike resource units into one total.

The Moderator panel reviews locally submitted partnership requests, calculated distribution recommendations, and projected shipment missions. Approve, reject and request-revision actions are isolated in the local browser draft with status history; they do not alter engine calculations, Supabase rows, production records, allocations, reservations, or dispatches. A projected mission is not a recorded or dispatched mission. There is no production authentication or authorization.

## Current integration verification

- `npm test`: 22 passed, 0 failed.
- `node --test src/core/*.test.js`: 14 passed, 0 failed, including packaged road routing, directed restrictions, blocked-way alternatives and no-route handling.
- `npm run lint`: passed.
- `npm run build`: passed.
- Browser smoke check: Overview, Map, Optimization, Partnerships and Simulation at 360, 390, 768, 1366 and 1920px (25 view/page combinations); no document horizontal overflow or browser console/page errors. Mobile navigation opened and closed, optimization produced its recommendation view, the map reported its missing route request without drawing a connector, and a simulated road blockage reset to baseline. Admin/Moderator links were absent from navigation.
- Mobile tables now retain readable column widths and scroll within their container; the 360px dashboard and 1366px map screenshots were captured during verification.

## Demo staff panel handover

The `feature/demo-staff-panels` branch adds visible Admin and Moderator navigation entries. Admin derives all counts and coverage from the active workspace and adapter snapshot. Moderator reviews local partnership requests and existing planner shipments; its review histories are browser-draft data. No auth, role enforcement, database write, allocation mutation, reservation, or dispatch is added.

- `npm test`: 22 passed, 0 failed.
- `npm run lint`: passed.
- `npm run build`: passed.
- Browser check: Admin and Moderator at 360, 390, 768, 1366 and 1920px; no page overflow or console/page errors. Mobile navigation opened/closed. Tested local partnership request approval, allocation rejection/approval, mission revision request and review-history persistence, then restored the browser's original local draft.
- Admin source table distinguishes packaged asset availability from attribution/documentation links. Mixed resource units are not summed together.

Changed files for the staff-panel addition:

- `src/App.jsx`
- `src/AdminPanel.jsx`
- `src/ModeratorPanel.jsx`
- `docs/FINAL_INTEGRATION_GUIDE.md`
- `frontend-review/INTEGRATION.md`

## Backend/API dependencies and remaining limitations

- The existing demo supplies only organizations, villages, resources, needs and allocations. It currently has no normalized route request, so the map cannot show a calculated route.
- Real route scenarios require engine input with origin/destination coordinates and `blockedSegments` containing processed OSM way IDs or directed edge IDs. The simulator's generic road-access toggle does not provide those IDs.
- Risk observations/forecasts, mission transaction responses, reservation/dispatch confirmation and server-side authorization are not wired. Partnership requests and reviews remain local demonstration state.
- The packaged OSM network is a bounded Sylhet pilot; the demo's synthetic village locations mostly fall outside it. No route result should be inferred for those villages.

## Changed files for frontend adapter integration

- `src/App.jsx`
- `src/Overview.jsx`
- `src/ReliefMap.jsx`
- `src/Analytics.jsx`
- `src/Missions.jsx`
- `src/Simulation.jsx`
- `src/App.css`
- `src/services/integrationService.js`
- `src/services/useWorkspaceIntegration.js`
- `src/integrationService.test.js`
- `docs/FINAL_INTEGRATION_GUIDE.md`
- `frontend-review/INTEGRATION.md`

Review the branch manually before team integration; the test, lint, build and browser results above are the actual local verification. Captured screens depict synthetic demonstration data. No deployment or submission steps are part of this handoff.

## Local verification

Dependency installation, ESLint, the production build and 20 Node tests passed. Headless desktop Chrome exercised nine pages at widths 360, 390, 768, 1024, 1366 and 1920. All 54 combinations fit the viewport. Checks covered both record forms, surplus details, encoded navigation URLs, local mission acceptance, optimization deep links, all eight simulation actions, six presets, reset isolation, unavailable map tiles, illustrative paths, empty search and unintended top-level zero text. A page-transition error during Leaflet zoom was fixed and retested. This run used the synthetic fallback. Live Supabase access, physical devices, assistive technology and field routing were outside the verified set.

## Deployment dataset readiness — `integration/preliminary-final`

### Packaged assets

| Asset | Path | Size | Source and license |
| --- | --- | ---: | --- |
| Sylhet city road pilot | `public/data/processed/osm/roads-pilot.json` | 169,527 bytes | OpenStreetMap contributors, ODbL 1.0; bbox `91.845,24.895,91.86,24.91` |
| Sylhet and Sunamganj ADM2 boundaries | `public/data/processed/boundaries/adm2-pilot.geojson` | 55,852 bytes | geoBoundaries/BBS/OCHA ROAP 2020, CC BY 3.0 IGO |
| ADM2 population estimates | `public/data/processed/population/adm2-worldpop-2020.json` | 2,122 bytes | WorldPop 2020, DOI `10.5258/SOTON/WP00645`, CC BY 4.0 |
| OSM attribution notice | `public/data/processed/osm/ATTRIBUTION.txt` | 264 bytes | ODbL 1.0 attribution and license URL |

All three paths configured in `src/data/deploymentDataset.js` returned HTTP 200 and parsed as the expected JSON/GeoJSON through both the local Vite server and production preview. Responses were 169,527, 55,852, and 2,122 bytes respectively in both environments.

### Routing check

`node scripts/benchmark-routing.mjs` reproduces a route from `[24.8997171, 91.854589]` to `[24.905524, 91.8530603]`: Dijkstra and A* each returned `ok` at 1.157800 km. Simulated blockage of OSM way `586966403` returned an alternate `ok` route at 1.180978 km. Blocking all graph edges returned `unreachable` with `No valid directed path exists`. The pilot has 393 retained ways, 2,338 graph nodes, 4,571 directed edges, and 12 connected components.

### Verification and limitations

- `npm test`: 39 passed, 0 failed.
- `npm run lint`: passed.
- `npm run build`: passed.
- Runtime inputs are bounded OSM geometry, two administrative polygons, and modeled 2020 population estimates. They are not national coverage, live routing, verified flood-safe navigation, observed population, confirmed disaster impact, or verified road closure data.
- OSM tags are retained, including 9 `oneway` tags. This extract has no `access`, `vehicle`, or `motor_vehicle` tags; turn restrictions and live road conditions remain unsupported.
- Raw downloads, the full-country road extract, Python environments, and credentials are not included. No frontend component was changed, and the packaged catalog is not yet wired into the judge-facing map.

### Changed files

- `public/data/processed/osm/ATTRIBUTION.txt`
- `public/data/processed/osm/roads-pilot.json`
- `public/data/processed/boundaries/adm2-pilot.geojson`
- `public/data/processed/population/adm2-worldpop-2020.json`
- `src/data/deploymentDataset.js`
- `src/core/deploymentDatasets.test.js`
- `scripts/benchmark-routing.mjs`
- `docs/BENCHMARK_REPORT.md`
- `docs/DATA_SOURCES.md`
- `docs/FINAL_INTEGRATION_GUIDE.md`
- `docs/GIS_PROCESSING.md`
- `docs/PHASE_1_REPORT.md`
- `docs/PHASE_2_REPORT.md`
- `docs/POPULATION_METHODOLOGY.md`
