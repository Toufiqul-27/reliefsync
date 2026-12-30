# ReliefSync

Same Resources. More Lives Reached.

During floods in Bangladesh, several teams may deliver to one village while another village still lacks supplies. ReliefSync gives NGO coordinators, volunteer dispatchers and local authorities a shared view of this problem using a synthetic demonstration. It addresses Domain C, SDG 17 — Partnerships for the Goals, and UN Target 17.17 through coordination between public authorities and civil society.

## Run locally

Use Node.js 22.12+ or the tested Node.js 26.15.1 with npm. From the repository root:

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. For a production check run `npm run build` and `npm run preview`. Run `npm run lint` and `node --test src/data.test.js` for the available checks.

## Demo walkthrough

1. Open Dashboard and select Food. The original sample has 170 kits demanded, 70 unmet and 30 excess. Filter by resource to preserve units.
2. Open Disaster map. Select Medicine and inspect Rajnagar. The location directory also works when map tiles are unavailable.
3. On fresh demo data, select Optimize Distribution. The fixture shifts 30 food kits from Lakshmipur to Joypur. The remaining shortage is 40 kits.
4. Inspect the boat-access suggestions in Partnerships. Request a collaboration and reload to see local persistence.
5. Add or edit a record under Resources or Village needs. Changes feed the dashboard. After editing the fixture inputs, the recommendation preview is unavailable. Use a fresh private browser session for the original demo.
6. Reports shows per-resource comparisons, available inventory by organization and a print control.

## Architecture and data

Vite serves a React single-page application. Hash navigation switches views. Forms update React state and persist under `reliefsync.demo.v1` in localStorage. Views share the fixture and metrics in `src/data.js`. Leaflet and React Leaflet load OpenStreetMap tiles. Recharts renders comparisons. Tailwind CSS, project styles and Lucide React provide styling and icons. Dependency versions are in `package-lock.json`.

For each need, fulfilled quantity is the smaller of allocated and required. Unmet demand and excess are calculated per village before summing by resource. Coverage is fulfilled divided by demand, rounded to a percentage. The optimization output is fixed. Partnership suggestions pair a boat-access shortage with a stock holder and a different organization holding transport stock. Transport inventory has no vehicle subtype in the frontend demo.

### Supabase configuration and schema

This frontend runs without environment variables, authentication or a Supabase client. Adding credentials alone does not enable synchronization. For future integration the team leader should confirm the variable names and data contract. A proposed Vite convention is `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in an untracked `.env.local`. Browser configuration is public. Keep privileged credentials server-side and preserve RLS.

The separate [core-engine migration](https://github.com/Toufiqul-27/reliefsync/blob/4352161fd7c59bc062ecb5b059d8bf55f15ee72e/supabase/migrations/202612310001_initial_reliefsync.sql) defines the following schema. Its deployment and runtime policies are unverified.

| Table | Purpose and constraints |
|---|---|
| organizations | UUID, name, organization and transport type, location |
| villages | UUID, unique name, coordinates, open or blocked road |
| resources | Unallocated stock, unique by organization and resource type |
| needs | Positive demand, priority and access, unique by village and resource type |
| allocations | Positive planned, dispatched or delivered amounts linked to resource and need, unique by organization, village and type |

The migration enables RLS and configures demo-row SELECT access for anonymous and authenticated roles. Shared edits, authenticated write policies and partnership persistence need an agreed server contract. The app currently uses names and local IDs. Database allocations reference UUIDs.

## Team work and AI disclosure

The team provided the project brief and selected the domain. Repository history credits Toufiqul Islam with the project starter and separate SQL migration, OpenAI Codex with the frontend implementation and test commits, and i-c-c-c with the attribution edit. Member 2 commissioned the QA and documentation audit. Codex generated frontend components, fixtures, styles, metric tests and setup notes, then assisted with browser checks, documentation and QA reporting. Commit counts do not measure effort.

All mapped locations, quantities, partners, requests and optimization results in the app are demonstration data. Live dispatch, synchronized inventory and delivery outcomes are unverified. See the [QA report and submission checklist](docs/QA_REPORT.md).
