# ReliefSync

Same Resources. More Lives Reached.

During floods in Bangladesh, several teams may deliver to one village while another village still lacks supplies. ReliefSync gives NGO coordinators, volunteer dispatchers and local authorities a shared view of this problem using a synthetic demonstration. It addresses Domain C, SDG 17 — Partnerships for the Goals, and UN Target 17.17 through coordination between public authorities and civil society.

## Run locally

Use Node.js 22.12+ or the tested Node.js 26.15.1 with npm. From the repository root:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Use Node.js 22.12+ and npm. Run `npm test`, `npm run lint`, `npm run build` and `npm run preview`. The local version starts with the bundled simulation if no backend is configured.

## Try the demo

No registration or credentials are required. Choose Dashboard → Food. Of 170 requested kits, 70 are missing in Joypur while Lakshmipur has 30 extra. Open Optimization → Optimize Distribution. The planner releases 30 excess planned kits and adds 40 from available stock to cover Joypur. Food coverage rises from 59% to a projected 100% in this synthetic scenario. Change Surma's available food to zero under Resources. Recalculate to see 40 kits unmet. Use Reload demo data to reset.

Partnerships pairs the supplier with a boat operator. A request is a browser-local simulation. Switch to Transport in Optimization to inspect trip reservations. Use Disaster map to see locations and Reports to print a per-resource comparison.

## Submission story and repeatable judging scenario

ReliefSync demonstrates SDG 17.17 through a concrete partnership workflow: NGOs and transport partners contribute resources, local needs expose gaps, and a transparent planner explains how limited stock is coordinated across organizations. Intended users are NGO coordinators, volunteer dispatchers, local response partners and public-sector coordinators.

1. Open the demo without an account and select **Dashboard → Food**.
2. Note 170 requested kits, 70 missing in Joypur, and 30 excess in Lakshmipur.
3. Open **Optimization → Optimize Distribution**.
4. Confirm the recommendation releases traceable planned excess, uses available stock, and displays before/after coverage.
5. Select **Transport** to inspect recorded trip reservations and **Partnerships** to submit a local simulated request.
6. Select **Disaster map** and **Reports** to inspect locations and print the comparison.
7. Use **Reload demo data** before repeating the scenario.

The bundled relief scenario is synthetic. The map basemap and regional GIS processing artifacts use real-source inputs, but displayed relief needs, organizations, road status and partnership activity are not field observations.

## Architecture, adoption and limitations

React/Vite provides the workspace; the existing allocation engine performs deterministic, category-separated planning with traceable excess reclamation and recorded transport reservations. Supabase is an optional read-only demo source with a bundled fallback. Leaflet/OSM provide the map. Python preprocessing under `scripts/gis/` validates regional GIS artifacts; JavaScript modules under `src/core/` contain routing, risk-screening and optimization prototypes. Large raw and generated GIS files remain excluded from Git.

The practical adoption model is lightweight: start with a shared read-only coordination view, import verified partner inventories and needs, and keep final dispatch decisions with accountable human operators. No registration or paid service is required for the fallback demo.

Routes are not verified flood-safe navigation. Risk screening is uncalibrated and cannot declare flood extent or road blockage. The demo does not prove real humanitarian impact. Authentication, RBAC, realtime collaboration, nationwide routing and administrative panels are intentionally out of scope for this submission.

## Verification

```sh
npm ci
npm test
npm run lint
npm run build
npm run dev
```

The current local verification is 33 JavaScript tests passing, ESLint passing and a successful production build. See `docs/SUBMISSION_READINESS.md` for the manual release checklist.

## Implementation and limitations

The React client reads five tables from Supabase REST with read-only demo policies. When unavailable, a labeled bundled dataset is used. Edits and requests persist only in this browser. The planner ranks by urgency and proportional shortage, then uses straight-line distance to choose compatible suppliers. It conserves inventory and reserves a recorded boat trip per boat shipment. It does not verify payloads, live routes, delivery, weather or field safety. Quantities, locations, road conditions, agencies and requests are simulated. Recommendations are calculated locally. No notifications or real dispatches are sent.

The integration layer also provides lazy, validated access to the compact pilot GIS assets under `/data/processed/`, real OSM planning routes, administrative boundaries, and WorldPop population estimates. See [`docs/FINAL_INTEGRATION_GUIDE.md`](docs/FINAL_INTEGRATION_GUIDE.md) and [`docs/FINAL_INTEGRATION_REPORT.md`](docs/FINAL_INTEGRATION_REPORT.md). GIS and population context remain separate from synthetic relief demand; weather/risk values are modelled or experimental and are not official warnings.

## Optional Supabase setup

In a dedicated Supabase project run the included SQL migration, then copy `.env.example` to `.env.local` and supply VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY from the dashboard. Run `npm run test:live` with network access. Build-time Vite values are visible to browsers. Never use privileged keys. The hosted version uses public read-only demo configuration.

| Table | Purpose and constraints |
|---|---|
| organizations | UUID, name, organization and transport type, location |
| villages | UUID, unique name, coordinates, open or blocked road |
| resources | Unallocated stock, unique by organization and resource type |
| needs | Positive demand, priority and access, unique by village and resource type |
| allocations | Positive planned, dispatched or delivered amounts linked to resource and need, unique by organization, village and type |

## Team, tools and AI disclosure

The team defined the coordination problem, chose SDG 17.17, supplied the repository and directed the frontend, QA and core work. OpenAI ChatGPT and Codex assisted with frontend components, styles, synthetic data, SQL, API integration, allocation logic, tests, QA, documentation, integration and demo preparation. No real beneficiary data is used.

React and React DOM render the interface. Vite, its React plugin, Tailwind CSS and the Tailwind Vite plugin build it. Lucide React provides icons, Recharts the charts, Leaflet and React Leaflet the map. Map tiles and data are © OpenStreetMap contributors (https://www.openstreetmap.org/copyright). Supabase provides PostgreSQL and REST. Browser storage retains drafts. ESLint and its plugins, globals, React types and Node test tools support development. See package-lock.json for pinned versions and transitive dependencies. The starter SVG/PNG assets are from Vite/React. ChatGPT Sites hosts the demo. Pandoc generates this documentation page. FFmpeg is used for the demonstration video.

[Repository](https://github.com/Toufiqul-27/reliefsync) · [Algorithm and tests](https://github.com/Toufiqul-27/reliefsync/blob/main/docs/CORE_ENGINE.md) · [Earlier QA report](https://github.com/Toufiqul-27/reliefsync/blob/main/docs/QA_REPORT.md)
