# Advanced frontend handoff

This local branch extends the preliminary demo from main commit de7060c. Run npm ci, npm run dev and open the URL Vite prints. The default workspace uses the existing bundled or read-only Supabase demo. The operations overview, disaster map, simulation and mission review are available in the main navigation. The existing dashboard, record editors, printable report and browser drafts remain accessible.

## Final integration handover — 2026-12-31

Reviewed and left for manual review on `feature/advanced-frontend`; no commit, merge or deployment was made.

### Implemented and verified

- The public app mounts only the relief-coordination workspace. Admin/Moderator navigation and development preview links are removed; their legacy hash URLs return to Overview. The judge-facing app makes no `/api/staff` requests.
- The main demo retains overview/dashboard, map, resource and village-need editing, local optimization, local NGO/transport partnership requests, projected impact and isolated disaster simulation. Simulation reset restores the scenario baseline.
- Staff screens remain in the source for manual review, but are not part of the public app entry point. Their fixtures and browser-generated identity/permissions are explicitly labeled prototype-only, not authentication or production security.
- Backend handoff requirements are documented in [ADMIN_FRONTEND_CONTRACT.md](../docs/ADMIN_FRONTEND_CONTRACT.md) and the existing data contract below.

### Actual verification results

- `npm.cmd test`: **29 passed, 0 failed**.
- `npm.cmd run lint`: **passed**.
- `npm.cmd run build`: **passed**; the production output has no StaffWorkspace chunk.
- `npm.cmd run test:staff`: **passed**. Headless Edge exercised every public route, resource creation, a local partnership request, scenario demand change/reset, road blockage and inventory reduction; hidden staff routes; zero staff API requests; zero console/page errors; and widths 360, 390, 768, 1366 and 1920 CSS pixels.
- Fresh synthetic overview captures: [desktop](./screenshots/sprint-overview-desktop.png) and [mobile](./screenshots/sprint-overview-mobile.png).

### Data behavior and remaining limitations

- Default content is synthetic. Optional Supabase access is read-only. User edits and partnership requests are browser-local; allocation recommendations are calculated by the local engine, not a live backend.
- Live GIS, verified road events, routing and dispatch require team-leader data/API integration. The map draws route geometry only when supplied; missing routes remain unavailable. Current source has no live river feed, forecast, authoritative boundaries, or mission transaction API.
- The staff gateway described in the contract is not implemented. Mock identities and permission checks provide no production security. No physical-device or assistive-technology audit was performed.

### Changed files for manual review

- Public UI: `src/App.jsx`, `src/App.css`, `src/Analytics.jsx`, `src/CommunityIntelligence.jsx`, `src/Missions.jsx`, `src/Overview.jsx`, `src/Records.jsx`, `src/ReliefMap.jsx`.
- Staff prototype, contract and checks: `src/staff/` (all files), `src/staff.test.js`, `scripts/check-staff.mjs`, `docs/ADMIN_FRONTEND_CONTRACT.md`.
- Project metadata and review artifacts: `package.json`, `package-lock.json`, `frontend-review/INTEGRATION.md`, and `frontend-review/screenshots/` (admin-users, moderator-mobile, sprint-overview-desktop, sprint-overview-mobile).

## Connecting the data owners' work

App.jsx owns routing, read-only source selection, draft persistence and one memoized call to planDistribution per workspace change. Simulation.jsx owns a separate snapshot and calls that same engine. Connect additional observations at the normalized workspace boundary after fetchDemo resolves. Supply timestamps from the source. Draft edit times and observation times have different meanings.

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

This frontend branch does not yet consume the deployment catalog below. The separate deployment data package now provides a bounded OSM pilot road network and two 2020 ADM2 boundaries; local route results remain planning estimates, not backend-verified routes. No station series, verified routing service, or mission transaction API is configured. Existing synthetic village road access and conceptual supply connections remain distinct from the packaged GIS data. Replacing local mission transitions requires backend-confirmed responses, permission checks and reservation/dispatch contracts from the team leader. Leave the local simulation available separately.

Review the branch locally and run npm test, npm run lint and npm run build before team integration. Screenshots in screenshots/ depict synthetic data. No deployment or submission steps are part of this handoff.

## Historical local verification (previous branch baseline)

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
