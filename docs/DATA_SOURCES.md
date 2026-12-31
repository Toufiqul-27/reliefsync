# Data sources and packaged deployment assets

## Packaged geographic data

- **Roads:** [OpenStreetMap](https://www.openstreetmap.org/copyright) Overpass extract for the Sunamganj pilot, requested bounds `24.95,91.30,25.12,91.55` (south, west, north, east). The packaged pilot retains OSM way IDs, ordered node references, geometry, and OSM way tags including one-way/access restrictions. Attribution: © OpenStreetMap contributors. The derived road database is distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Turn restrictions and detailed vehicle profiles are not implemented by the routing engine.
- **Boundaries:** geoBoundaries Bangladesh ADM2 2020 snapshot, filtered to Sylhet and Sunamganj; source attribution: geoBoundaries (BBS/OCHA ROAP); [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/).
- **Population:** WorldPop Bangladesh `bgd_ppp_2020.tif`, DOI [10.5258/SOTON/WP00645](https://doi.org/10.5258/SOTON/WP00645), aggregated for those two ADM2 geometries; attribution: WorldPop, University of Southampton; [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Values are modeled 2020 estimates, not observed residents, disaster victims, or verified relief demand.

The deployment catalog at `src/data/deploymentDataset.js` points to tracked static assets under `public/data/processed/`. Source files, raw downloads, and processing environments are not part of the deployment package.

- [Geofabrik Bangladesh](https://download.geofabrik.de/asia/bangladesh.html) provides OSM-derived geographic records under ODbL. The national index contains 12,693 records. Pilot files include 1,464 mapped facilities, 152 transport features and 2,272 waterways. Their presence does not establish availability or navigability.
- The separate WorldPop 2025 grids and demographic summaries are experimental processing inputs. Overview uses the 2020 file described above.

## Other sources and limitations

- **Open-Meteo Forecast API** — `GET https://api.open-meteo.com/v1/forecast`; documented hourly `precipitation` is returned in millimetres when `precipitation_unit=mm`. It is forecast data, not a river observation. Documentation: https://open-meteo.com/en/docs.
- **FFWC/BWDB** — no verified endpoint path or response schema is configured. Do not treat unavailable readings as zero or fabricate station data.
- OSM-derived routes are planning estimates, not verified flood-safe navigation. Simulated road closures are scenarios, not confirmed real-world events.
