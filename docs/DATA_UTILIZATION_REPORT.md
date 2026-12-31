# ReliefSync data utilization report

## Release status

The current map uses the national index, pilot facilities, roads and district boundaries. Overview uses WorldPop 2020. Elevation is packaged as context only. Earlier processing notes below describe intermediate snapshots. See [current integration](FINAL_INTEGRATION_REPORT.md).

## Processing history

This sprint used existing local inputs only. No datasets were downloaded. Raw national archives and rasters remain outside the frontend bundle; compact processed outputs are the deployment surface.

## Dataset inventory and utilization

| Dataset | Original/source | Raw size | Processed size | Validation | Deployment | Consumer | Frontend handover | Actual output | Limitation |
|---|---|---:|---:|---|---|---|---|---|---|
| OSM roads | OpenStreetMap/Overpass | 356,481,150 B PBF | 4,971,688 B | 2,764 ways; graph valid | public | routing engine | map integration: `load("roads")` | 35,926 nodes, 73,032 edges, 81 components | conditions unverified |
| OSM locations | OpenStreetMap/Overpass | 1,052 B | 1,052 B | point records; bilingual fields retained | public | geographic service | search via `searchLocations` | English/Bengali search fields | source has mojibake Bengali bytes in some records |
| OSM hospitals | OpenStreetMap/Overpass | 1,676 B | 2,074 B | point/center normalization | public | proximity service | `nearestFacilities` | nearest mapped facilities | mapped does not mean operational |
| OSM rivers | OpenStreetMap/Overpass | 281,514 B | 463,533 B | processed geometry | public | geographic service | `load("rivers")` | lazy river layer data | no flood extent inference |
| OSM shelters | OpenStreetMap/Overpass | 331 B | 335 B | processed records | public | geographic service | `load("shelters")` | lazy shelter records | availability unverified |
| Boundaries ADM1/2/3 | geoBoundaries | 90,586 / 1,686,303 / 3,986,043 B | 16,957 / 140,282 / 749,579 B | GeoJSON assets | ADM1/2/3 public | geographic service | `load("adm1"|"boundaries"|"adm3")` | administrative context | no name-only joins |
| WorldPop 100m/1km/age-sex | WorldPop 2025 | 55,253,973 / 837,529 / 47,630,476 B | compact summaries 374 / 370 / 501 B | numeric estimates and IDs | compact summaries public | population service | `summarizePopulation` | population totals and age indicators where supplied | not victims or demand |
| Historical climate | existing weather history | 62,415 + 62,457 B | 326,328 B | timestamps/units preserved | public | climate/risk handover | `load("climate")` | historical series available | no fabricated observations |
| Discharge history | existing local files | 7,786 + 7,139 B | not promoted | source retained for future adapter | pending | risk input preparation | pass validated input to risk engine | no official station claim | FFWC unavailable |
| Elevation | pilot source | 37 B | not promoted | insufficient for modeled flood extent | pending | none | unavailable state | no inference made | cannot support extent screening alone |

## Services and contracts

```js
import { createGeographicDataService } from "./services/geographicDataService.js";
const geo = createGeographicDataService();
const roads = await geo.load("roads");
const places = await geo.load("locations");
const matches = geo.searchLocations(geo.records(places.data), "Sunamganj");
```

`load(kind)` returns `{ status: "ready", data, url }` or `{ status: "unavailable", data: null, reason, url? }`. `searchLocations(items, query)`, `filterByBounds(items, bounds)`, `nearestFacilities(items, [lat, lon], limit?)`, and `summarizePopulation(rows, ageSexRows?)` are pure functions. Population output includes `dataType: "estimated population"` and `demandConversion: "disabled"`.

## Verification

- `npm test`: 43 passed, 0 failed.
- `npm run lint`: passed.
- `npm run build`: passed.
- `git diff --check`: passed.
- Routing benchmark: Dijkstra 8.625 ms, A* 8.025 ms, same 1.567 km route.
- Graph construction: 172.146 ms for 4,971,688-byte road asset.
- Optimization benchmark: 20 scenarios per strategy; conservation true for all strategies.

## Audit before Geofabrik completion

- The 977 MB Geofabrik shapefile archive is present but **not processed or consumed**. No repository script references the archive; the pipeline uses geoBoundaries GeoJSON instead.
- The 340 MB national OSM PBF **was consumed** by `scripts/gis/extract_pbf_roads.py` using pyosmium. Its compact pilot output is `data/processed/osm/roads-pilot-from-pbf.json` (55,653,624 B), but the deployed 4,971,688-byte Overpass pilot roads asset is the current frontend routing asset. The national PBF itself is not deployed.
- Source Bengali fields are valid Unicode Bengali after UTF-8 reprocessing; the terminal's Windows code page can display them as mojibake. The processing script now reads UTF-8 with BOM support and repairs only genuine Latin-1/UTF-8 double-decoding patterns.
- Actual raw OSM counts: locations 2, hospitals 4, rivers 34, shelters 0. Shelters are an empty valid dataset, not fabricated records. Processed hospital output contains 4 records; processed shelter output contains 0.
- Elevation source contains only four values (`17, 11, 7, 11` metres) and no coordinates, so it is exposed as geographic context rather than a raster or flood model.
- Existing modeled discharge files contain 372 daily values for Sylhet and 372 for Sunamganj. `normalizeModeledDischarge()` exposes them as `m3/s` with an explicit modeled/non-observation warning.
- Coverage is explicitly pilot for deployed OSM/facility assets and Sylhet/Sunamganj for the deployed boundary/population subsets. National raw rasters, the national PBF, and the Geofabrik archive remain non-deployed source material.

## Geofabrik completion

The local `data/raw/geo/bangladesh-latest-free.shp.zip` archive is **1,024,416,261 bytes** and was inspected through GDAL `/vsizip/` without extraction. All inspected layers use EPSG:4326 and carry Geofabrik/OpenStreetMap ODbL provenance.

| Layer | National features | Output | Output size |
|---|---:|---|---:|
| Places | 5,462 | national location index contribution | 4,868,694 B combined index |
| POIs | 48,509 | filtered health/emergency index contribution | combined index |
| Roads | 601,381 | inspected only; existing routing graph reused | not duplicated |
| Waterways | 38,731 | pilot waterways | 424,823 B |
| Transport | 4,474 | pilot transport infrastructure | 31,526 B |

The generated national index contains **12,693 deduplicated records** with source IDs, names, optional Bengali fields, coordinates, feature type, and source metadata. Pilot outputs contain facilities (299,261 B), waterways, and transport infrastructure. Pilot filtering uses longitude 91.0–92.5 and latitude 24.4–25.3. National places/filtered POIs are Bangladesh-wide. Administrative association fields are not fabricated; future joins must use actual geometry intersections with the boundary layers.

Processing script: `scripts/gis/process_geofabrik.py`. It uses `geopandas`, `pyogrio`, `shapely`, and EPSG:4326 geometry filtering. The compact outputs are exposed through `createGeographicDataService()` as `nationalLocations`, `pilotFacilities`, `pilotWaterways`, and `pilotTransport`; roads continue through the existing compact graph contract.

## Implemented vs pending

Implemented and tested: compact asset loading, schema-safe unavailable states, OSM graph routing, road restrictions, location search, facility proximity, boundary/river/shelter loading, population separation from demand, resource conservation, and optimization/partnership adapter contracts.

The map consumes national search and nearby facility data. Overview uses the WorldPop 2020 ADM2 estimates. Other packaged files are not necessarily displayed. Pending research validation: age-sex raster aggregation beyond the existing processed summaries, a verified flood-station endpoint, and a calibrated vulnerability model. No operational claim should be made for those pending areas.
