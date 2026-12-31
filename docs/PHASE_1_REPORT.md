# Phase 1 report

> Current-checkout note (2026-12-31): the historical local processing run below is not the deployment package in this branch. Its raw inputs, 2025 population rasters, and generated outputs are not included. The currently packaged geographic assets and their sources are documented in `docs/DATA_SOURCES.md` and `docs/GIS_PROCESSING.md`; population deployment data is WorldPop 2020 for Sylhet and Sunamganj ADM2.

## Dataset validation and preprocessing (2026-12-31)

`scripts/gis/phase1_process.py` validates the available raw data and produces pilot-area outputs under `data/processed/`. It handles UTF-8 BOM JSON, validates GeoJSON geometry, records raster CRS, dimensions, nodata, bounds and finite samples, and records missing/invalid/validated datasets in `data/processed/dataset-manifest.json`.

The run validated 77 datasets (3 boundary files, 5 OSM extracts, 6 weather/history files, 2 WorldPop rasters, metadata, and 60 age-sex rasters), with 0 missing and 0 invalid datasets. Processing time was 3.701 seconds on the local workstation. Output files are intentionally untracked review artifacts and do not include the raw PBF, ZIP, or virtual environment.

Generated outputs include pilot boundary GeoJSON for ADM1–ADM3, pilot OSM JSON for roads, locations, hospitals, rivers and shelters, ADM2/ADM3 1km population estimates, ADM2 age-sex estimates, historical climate preservation, and the machine-readable manifest.

Population values are raster-cell sums intersecting administrative geometries. Children under five uses age bands `00` and `01`; adults 65+ uses `65`, `70`, `75`, `80`, `85`, and `90`; sex totals sum the 20 available age bands for each sex. These are 2025 WorldPop estimates, not confirmed disaster victims, verified demand, or operational counts. The age-band interpretation must be reviewed against the WorldPop release documentation before publication.

Completed 2026-12-31 on `feature/decision-engine`, without changing the existing frontend screens or production database.

Implemented `src/services/cacheService.js`, `weatherService.js`, `floodService.js`, and `geoService.js`. Weather uses the documented Open-Meteo forecast endpoint with rainfall normalization, millimetre validation, timestamps, timeout, memory cache, stale fallback, and forecast labeling. Flood ingestion is fail-closed and schema-validating because FFWC/BWDB hosts were unreachable from the execution environment; no readings or endpoint paths were fabricated. Geographic records are deliberately absent until sourced and licensed.

Baseline: lint passed, 18 existing tests passed, and build passed. Phase 1 tests cover valid/invalid weather, invalid coordinates, missing measurements, cache/stale fallback, offline errors, flood endpoint absence, and timeout. Run `npm test`, `npm run lint`, and `npm run build` for the final local check.

Limitations: live FFWC endpoint verification, station inventory, administrative boundaries, and live Open-Meteo retrieval require network access. No frontend integration was performed. Synthetic demo data remains separate in `src/data.js` and is not presented as observed data.

AI disclosure: Codex assisted with service scaffolding, tests, and documentation; no real readings, coordinates, NGO locations, credentials, or operational claims were generated.
