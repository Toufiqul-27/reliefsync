# Phase 2 report

Implemented the modular routing engine under `src/core/` and the processed-dataset adapter. It uses actual OSM way/node identifiers and generated pilot road geometry, supports directed one-way roads including reverse one-way, access restrictions, Dijkstra/A*, snapping limits, blocked-road simulations, alternative routes, and explicit no-route responses.

The actual benchmark is recorded in `docs/BENCHMARK_REPORT.md`. A separate pyosmium pass over the downloaded Geofabrik PBF produced 57,674 pilot-bounding-box road ways and a 55,653,624-byte processed extract. The existing Overpass-derived file remains the default benchmark input because it is the existing curated pilot extract; set `RELIEFSYNC_ROADS` to the PBF output to benchmark that extract.

All outputs are planning estimates. They are not verified flood-safe navigation and do not infer road blockage from rainfall or discharge.
