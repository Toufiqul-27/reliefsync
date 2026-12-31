# Data sources and packaged deployment assets

## Packaged geographic data

- **Roads:** [OpenStreetMap](https://www.openstreetmap.org/copyright) map API extract for Sylhet city, bounding box `91.845,24.895,91.86,24.91`, retrieved 2026-12-31. The packaged pilot retains OSM way IDs, ordered node references, geometry, and OSM way tags including one-way/access restrictions. Attribution: © OpenStreetMap contributors. The derived road database is distributed under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Turn restrictions and detailed vehicle profiles are not implemented by the routing engine.
- **Boundaries:** geoBoundaries Bangladesh ADM2 2020 snapshot, filtered to Sylhet and Sunamganj; source attribution: geoBoundaries (BBS/OCHA ROAP); [CC BY 3.0 IGO](https://creativecommons.org/licenses/by/3.0/igo/).
- **Population:** WorldPop Bangladesh `bgd_ppp_2020.tif`, DOI [10.5258/SOTON/WP00645](https://doi.org/10.5258/SOTON/WP00645), aggregated for those two ADM2 geometries; attribution: WorldPop, University of Southampton; [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Values are modeled 2020 estimates, not observed residents, disaster victims, or verified relief demand.

The deployment catalog at `src/data/deploymentDataset.js` points to tracked static assets under `public/data/processed/`. Source files, raw downloads, and processing environments are not part of the deployment package.

## Other sources and limitations

- **Open-Meteo Forecast API** — `GET https://api.open-meteo.com/v1/forecast`; documented hourly `precipitation` is returned in millimetres when `precipitation_unit=mm`. It is forecast data, not a river observation. Documentation: https://open-meteo.com/en/docs.
- **FFWC/BWDB** — no verified endpoint path or response schema is configured. Do not treat unavailable readings as zero or fabricate station data.
- OSM-derived routes are planning estimates, not verified flood-safe navigation. Simulated road closures are scenarios, not confirmed real-world events.
