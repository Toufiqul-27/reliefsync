# ReliefSync

Same Resources. More Lives Reached.

## About
A disaster relief coordination and resource optimization platform.

## SDG
SDG 17 - Partnerships for the Goals
Target 17.17
## Frontend demonstration

Run `npm ci` and `npm run dev` from the repository root. Open the local URL printed by Vite. Run `npm run build` for production, `npm run lint` for static checks, `npm test` for unit tests and `npm run test:live` for an optional read-only Supabase integration check.

All organization, village, stock and allocation records are synthetic. The default read-only Supabase dataset is fetched over its REST API using a publishable key; a clearly labeled bundled fallback is available offline. Edits and partnership requests persist in the browser only. The dynamic priority-first allocation engine uses current demand, stock, traceable planned excess, access restrictions and available boat trips. Proposed shipments are not dispatched and real routes and payload capacity are not verified.

See docs/CORE_ENGINE.md for the algorithm, setup, tests and limitations.

### AI assistance and dependencies

i-c-c-c generated the frontend components, synthetic fixtures, styles, metric tests and setup notes from the team's ReliefSync brief. The team supplied the project definition and repository starter. React and Vite provide the app and build tooling. Tailwind CSS provides styling utilities, Lucide React supplies icons, Leaflet and React Leaflet display OpenStreetMap tiles, and Recharts renders the comparison charts. Browser storage holds demo edits. See package-lock.json for dependency versions.

ChatGPT assisted the team leader with the Supabase database schema and seed, REST integration, dynamic allocation engine, tests and code documentation.
