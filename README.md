# ReliefSync

[Open the demo](https://reliefsync-taupe.vercel.app/) · [Field guide](https://reliefsync-taupe.vercel.app/docs/) · [Source code](https://github.com/Toufiqul-27/reliefsync) · [Round history](https://github.com/Toufiqul-27/reliefsync/commits/main/)

**Domain C · SDG 17 · Target 17.17**  
NGO coordinators, volunteer dispatchers and local authorities can use ReliefSync to plan joint relief deliveries. In the Sylhet and Sunamganj demonstration, one organization has food and another has boats. A coordinator can see where supplies are short, which allocations can change and who could provide transport.

**No login, payment or credentials are required.** The public demo runs on Vercel. All relief operations are simulated.

## Try a joint delivery

1. In [Dashboard](https://reliefsync-taupe.vercel.app/#dashboard), select **Food**. Joypur needs 90 kits and has 20 allocated. Lakshmipur needs 80 and has 110 allocated. Only 100 of the 170 requested kits cover needs where they are allocated.
2. In [Optimization](https://reliefsync-taupe.vercel.app/#optimization), select **Optimize Distribution**. The plan moves 30 eligible excess kits and draws 40 from available stock. Projected food coverage rises from **59% to 100%**. These are proposed allocations, not completed deliveries.
3. In [Partnerships](https://reliefsync-taupe.vercel.app/#partnerships), inspect the proposal pairing Surma Relief Collective with Haor Boat Network for Joypur. Submit a simulated request. Check its status in the same browser.
4. Open [Simulation](https://reliefsync-taupe.vercel.app/#simulation) to explore changed constraints. For a repeatable inventory check, set Surma’s available food to zero in Resources and recalculate. Expect 40 unmet kits. **Reload demo data** clears the local draft, so save any results you need first.
5. Open [Reports](https://reliefsync-taupe.vercel.app/#reports) for a per-resource comparison. Food kits, litres, medicine packs and transport trips have separate totals.

## Explore the map

In [Disaster map](https://reliefsync-taupe.vercel.app/#disaster-map), enter **সুনামগঞ্জ** or **Sunamganj**. Select a result under Bangladesh places. The national index includes 12,693 records. Names and administrative labels vary by source. The separate workspace directory filters only demo records, so it can show zero even when a geographic match exists.

Choose **View pilot route**, then **Simulate pilot road closure**. The fixed Sunamganj example changes from about 1.54 km to 1.61 km. Restore the road to repeat. The example uses A* on a local graph. Tests compare its distance with Dijkstra. Selecting a national search result does not calculate a route to that place.

## Access and limitations

- [Admin panel](https://reliefsync-taupe.vercel.app/#admin-panel) shows the active workspace, inventory, shortages and loaded datasets. [Moderator panel](https://reliefsync-taupe.vercel.app/#moderator-panel) demonstrates request, recommendation and mission reviews. Both are public previews without authenticated roles or permission enforcement.
- Organizations, villages in the relief scenario, coordinates assigned to demo teams, needs, inventory, allocations, urgency, transport capacity, closures and mission activity are synthetic. Decisions and edits stay in the browser. No backend approvals, notifications, dispatches or real deliveries occur.
- The planner prioritizes urgency and proportional shortage, checks stock and transport, and uses straight-line distance to rank compatible suppliers. It reserves trips in the plan. It does not verify vehicle payloads or use the map example to establish access.
- Road conditions, flood extent and facility operations are unverified. Nearby places use straight-line distances. The shelter extract has zero records. There is no official flood-warning service. Population estimates do not determine beneficiary counts or kit demand.

## Run the submitted version

Use Node.js 24 and npm. Clone the repository and check out the exact commit listed in the submission before installing. The bundled demo needs no Python, Supabase account or raw GIS archives.

```sh
git clone https://github.com/Toufiqul-27/reliefsync.git
cd reliefsync
# Replace SUBMITTED_SHA with the full GitHub commit from the entry.
git checkout --detach SUBMITTED_SHA
npm ci
npm run dev
```

Open the local URL printed by Vite. In a second terminal at the repository root run the checks below. Preview serves the built application and its public documentation at `/docs/`.

```sh
npm run verify
npm run preview
```

`npm run verify` runs `npm test` (including nested suites), `npm run lint` and `npm run build`. For the optional live data check use `npm run test:live` with a configured demo database. The legacy `test:staff` script targets earlier hidden routes. Use the public panel walkthrough above for this release.

## Optional Supabase setup

Use an isolated demo project and the [SQL migration](https://github.com/Toufiqul-27/reliefsync/tree/main/supabase/migrations). Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Never put secret or service-role keys in browser configuration. Keep local environment files out of Git.

The client reads organizations, villages, resources, needs and allocations from Supabase PostgreSQL through REST. The hosted demo uses read-only synthetic records with a bundled fallback. Browser drafts are local to the device.

## Data sources and attribution

- [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) provide map data under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Leaflet displays OSM tiles. Overpass supplies the Sunamganj pilot road extract (2,764 ways) and local mapped features. [Geofabrik Bangladesh](https://download.geofabrik.de/asia/bangladesh.html) supplied the place index, facility, transport and waterway extracts. These layers have different geographic coverage.
- [geoBoundaries](https://www.geoboundaries.org/) supplies Bangladesh administrative geometries (BBS/OCHA ROAP, ADM2 2020, [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/)). The main map includes Sylhet and Sunamganj districts.
- [WorldPop, University of Southampton](https://doi.org/10.5258/SOTON/WP00645) supplies the modeled **2020** population estimates shown on Overview ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Separate [WorldPop](https://www.worldpop.org/) 2025 grid and age-sex summaries are processing outputs.
- [Open-Meteo](https://open-meteo.com/en/docs) supplied forecast, historical weather, elevation and modeled river discharge inputs for experimental services. The four elevation values lack verified spatial pairing. No live FFWC/BWDB observations are used.

## Tools, authorship and AI disclosure

The team chose the coordination problem and target, defined the scenario, collected inputs and directed development, testing and deployment. OpenAI ChatGPT and Codex assisted with design, code, synthetic records, SQL, allocation and routing logic, GIS processing, integration, testing, documentation and demo preparation. The team is responsible for validating the submitted work.

React and React DOM render the interface. Vite, its React plugin, Tailwind CSS and its Vite plugin build the app. Lucide React supplies icons, Recharts renders charts, and Leaflet with React Leaflet renders maps. Starter assets came from React and Vite. GitHub hosts source history, Vercel hosts the app, and Supabase provides the optional data service.

Node.js, npm, ESLint, @eslint/js, globals, React Hooks and React Refresh lint plugins, React type packages, Playwright and playwright-core support development and checks. Pandoc generated this guide. FFmpeg supported earlier demo preparation. The [npm lockfile](https://github.com/Toufiqul-27/reliefsync/blob/main/package-lock.json) records dependency versions.

Optional Python preprocessing uses GeoPandas, pandas, NumPy, Shapely, Rasterio, PyProj, Pyogrio, GDAL, pyosmium and Requests. See [Python dependencies](https://github.com/Toufiqul-27/reliefsync/blob/main/requirements-gis.txt), [GIS scripts](https://github.com/Toufiqul-27/reliefsync/tree/main/scripts/gis) and [data inventory](https://github.com/Toufiqul-27/reliefsync/blob/main/docs/DATA_UTILIZATION_REPORT.md). Raw national archives are excluded. Vite copies the tracked extracts from `public/data/processed/` into the build.
