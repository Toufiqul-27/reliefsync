# Phase 2 report

The routing engine under `src/core/` uses OSM way/node identifiers and supports directed one-way roads, the available access tags, Dijkstra/A*, snapping limits, blocked-road simulations, alternatives, and explicit no-route responses. It does not model turn restrictions, detailed vehicle profiles, live road conditions, or flood safety.

The current deployment pilot is the bounded Sylhet city OSM API extract packaged at `public/data/processed/osm/roads-pilot.json` (393 retained ways, 2,338 graph nodes, 4,571 directed edges). No full-country Geofabrik/PBF extract is included in this checkout. Reproducible Dijkstra, A*, blockage, alternatives, and no-route results are recorded in `docs/BENCHMARK_REPORT.md`.

All route outputs are planning estimates. They are not verified flood-safe navigation and do not infer road blockage from rainfall or discharge.
