# ReliefSync

Same Resources. More Lives Reached.

## About
A disaster relief coordination and resource optimization platform.

## SDG
SDG 17 - Partnerships for the Goals
Target 17.17
## Frontend demonstration

Run `npm ci` and `npm run dev` from the repository root. Open the local URL printed by Vite. Run `npm run build` for production, `npm run lint` for static checks and `node --test src/data.test.js` for allocation checks.

All organizations, needs, stocks, locations and recommendations in this demonstration are synthetic. Edits and partnership requests persist in this browser. The optimization fixture redistributes 30 food kits and is available only for the original dataset. Live Supabase persistence, cross-organization requests and the allocation engine require the team leader's API contract. Compare inventory and demand within a resource category. Coverage caps allocations at each village's demand.

### AI assistance and dependencies

OpenAI Codex generated the frontend components, synthetic fixtures, styles, metric tests and setup notes from the team's ReliefSync brief. The team supplied the project definition and repository starter. React and Vite provide the app and build tooling. Tailwind CSS provides styling utilities, Lucide React supplies icons, Leaflet and React Leaflet display OpenStreetMap tiles, and Recharts renders the comparison charts. Browser storage holds demo edits. See package-lock.json for dependency versions.
