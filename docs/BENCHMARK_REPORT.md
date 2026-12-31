# Packaged OSM pilot routing verification

Run `node scripts/benchmark-routing.mjs` from the repository root to reproduce these checks against `public/data/processed/osm/roads-pilot.json`.

## Packaged network

- Source: OpenStreetMap API map extract, bbox `91.845,24.895,91.86,24.91`, retrieved 2026-12-31.
- Road asset: 169,527 bytes; 393 retained highway ways.
- Built graph: 2,338 nodes, 4,571 directed edges, 12 connected components.
- The extract retains OSM node references and way tags; 9 ways include a `oneway` tag. No `access`, `vehicle`, or `motor_vehicle` tags were present in this tile. The engine does not model turn restrictions, detailed vehicle profiles, live conditions, or flood safety.

## Reproducible route and scenarios

Origin `[24.8997171, 91.854589]` (OSM node `264490559`) to destination `[24.905524, 91.8530603]` (OSM node `5607394745`), with a 0.01 km snap limit:

- Dijkstra: `ok`, 1.157800 km, 73 directed edges.
- A*: `ok`, 1.157800 km, 73 directed edges.
- Simulated blockage of OSM way `586966403`: alternate route `ok`, 1.180978 km, avoids the blocked way.
- `alternativeRoutes` also returns two additional planning alternatives at 1.259679 km and 1.710704 km.
- Blocking every directed edge returns `unreachable` with reason `No valid directed path exists`.

One local run built the graph in 12.78 ms; Dijkstra took 5.701 ms and A* 3.407 ms. Timings are machine/load dependent and are not performance guarantees. Every route is a planning estimate, not verified navigation or a road-condition claim.
