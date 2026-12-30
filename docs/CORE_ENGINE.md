# Core engine and data integration

## Data flow

1. The React client requests five Supabase REST endpoints with a **publishable** key.
2. RLS provides only fictional demo records. SQL-managed organizations, villages, resources, needs and allocations are normalized into the workspace format; allocation source and status are retained.
3. Judges can edit inventory and village demand in an isolated browser draft. Drafts and local partnership requests persist in localStorage, never in the shared database. Reload demo data restores the baseline with confirmation.
4. If the public API is unavailable, the UI explicitly displays an offline synthetic fallback. No login or payment is required.

The default project URL and publishable key are intentionally public and restricted by SELECT-only RLS. To use a different demo database, copy `.env.example` to `.env.local` and set both public variables. Do not use a service-role key or a secret key in Vite.

## Allocation rules

`src/engine.js` is a deterministic greedy planner:

- Track quantities separately by resource category and supplier.
- Detect over-allocation at each village. Return only traceable **planned** surplus to its source's stock; dispatched, delivered or manually entered allocations without provenance cannot be reclaimed.
- Prioritize Critical, then High, then Normal needs. For equal urgency, prioritize proportional unmet demand, then stable ID.
- Prefer nearer eligible suppliers using straight-line Haversine distance. This is not a navigation route.
- Respect blocked roads and boat-required access. Each additional cargo shipment to a boat-only village reserves one available trip from a recorded boat provider. The trip cannot be reused.
- Road deliveries require a road-capable supplier. Limited-road access is provisional; real route and payload capacity are unverified.
- Never consume more stock than available or allocate above an unmet need. Existing unrecoverable excess can remain visible.
- Explain recommended shipments, reclaimed surplus, matching partner, remaining stock and unresolved need. The plan is a recommendation, not a delivery.

## Demonstration (fictional dataset)

| Resource | Before fulfilled / demand | Proposed fulfilled / demand |
| --- | --- | --- |
| Food | 100 / 170 kits (59%) | 170 / 170 kits (100%) |
| Water | 220 / 420 litres (52%) | 420 / 420 litres (100%) |
| Medicine | 0 / 60 packs (0%) | 60 / 60 packs (100%) |

The planner reclaims 30 planned excess food kits and recommends 70 additional kits to Joypur, 200 litres to Islampur and 60 medicine packs to Rajnagar. Two recorded boat trips are reserved; 10 remain. These are simulated recommendations, not verified real relief deliveries or measured social impact.

Demonstrate a shortage by changing Surma's Food inventory to zero: the plan can only reclaim the 30 traceable excess kits and leaves 40 kits unmet. Set Haor's Transport inventory to zero and verify boat-required needs remain unmet.

## Reproduction

```bash
npm ci
npm test
npm run lint
npm run build
npm run test:live   # optional; reads real Supabase demo endpoints, needs network
npm run dev
```

## Known limitations

- Greedy heuristic; not a global optimal solver. Existing fulfilled allocations are retained, so the engine does not reroute all previously planned shipments.
- Boat capacity is one recorded trip per proposed shipment, with no cargo payload model. Road safety, journey duration, weather, operational availability and dispatch are not validated.
- Browser drafts and partnership requests are real local operations, but there is no cross-user synchronization, communication, user authentication, or dispatch tracking in this MVP.
- Database records and fallback fixtures are synthetic. Base map tiles depend on OpenStreetMap availability.
- No personal data or production credentials are required.

## AI disclosure

ChatGPT assisted the team leader in creating the Supabase schema and seed migration, integration, allocation heuristic, tests, and related documentation. The project design and SDG selection came from the team. The existing frontend components, design and prior fixtures were preserved and adapted to consume the core engine.

## Verification on the integrated core branch

- `npm ci`: passed.
- `npm test`: 18 tests passed (including stock conservation, transport reservations, changing demand/stock, inaccessible locations, traceable excess and API normalization/error handling).
- `npm run lint`: passed.
- `npm run build`: passed.
- `npm run test:live`: passed using the public read-only API, reading 3 organizations, 4 villages, 4 resources, 4 needs and 3 allocations. Results matched the demonstration table above.
- Interactive browser QA still requires review on the team's browser or deployed preview. The execution environment's Chromium executable was missing and its official download was unavailable; no browser pass is claimed.
