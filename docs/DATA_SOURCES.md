# Phase 1 data sources

## Verified integrations

- **Open-Meteo Forecast API** — `GET https://api.open-meteo.com/v1/forecast`; documented hourly `precipitation` is returned in millimetres when `precipitation_unit=mm`. It is forecast data, not a river observation. Documentation: https://open-meteo.com/en/docs (checked 2026-12-31).
- **FFWC/BWDB** — official sites `https://ffwc.gov.bd/` and `https://api.ffwc.gov.bd/` were checked from this environment on 2026-12-31 but both were unreachable. No endpoint path or response schema was assumed, and no readings were imported. Configure `fetchFloodStations({ endpoint })` only after independently verifying a permitted endpoint and its schema.

## Geographic records

This phase adds validation utilities but no fabricated locality, NGO, station, or boundary records. Coordinates must be supplied with a source URL, verification date, and license. OpenStreetMap attribution remains required for the existing basemap: https://www.openstreetmap.org/copyright.

## Licensing and provenance

Open-Meteo documents free non-commercial API access and attribution requirements in its documentation. FFWC/BWDB reuse terms and any API terms must be confirmed before publishing station data. The repository contains no copied government readings.
