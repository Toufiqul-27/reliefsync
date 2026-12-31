# ReliefSync real-data contract

The services are independent of the existing synthetic planner and do not mutate Supabase or frontend state.

`fetchRainfallForecast({ latitude, longitude, fetchImpl?, timeoutMs?, cache?, cacheTtlMs? })` returns `{ source, sourceUrl, dataType: "forecast", latitude, longitude, unit: "mm", rainfall: [{ timestamp, precipitationMm, dataType: "forecast" }], freshness: "fresh"|"stale", stale }`. Missing precipitation is `null`. A stale cached response includes `staleAgeMs` and `warning`; without usable cache the function throws.

`fetchFloodStations({ endpoint, fetchImpl?, timeoutMs? })` returns `{ stations, dataType: "observation", sourceUrl }`. Each station has `id`, `name`, `position: [latitude, longitude]`, `river`, `waterLevelM`, `dangerLevelM`, `observedAt`, and `dataType: "observation"`. Missing measurements are `null`. It refuses to run without an explicitly verified endpoint.

`normalizeGeoRecord(record)` validates coordinates and returns a record with `sourceUrl`, `verifiedAt`, and `license`. `isValidCoordinate([lat, lon])` accepts WGS84 ranges only.

Example forecast item: `{ timestamp: "2026-12-31T00:00:00.000Z", precipitationMm: 2.5, dataType: "forecast" }`.

Frontend integration: call the weather service from an effect, render `freshness`, and label values “forecast”. Render flood values only when `waterLevelM !== null`; show source attribution and `observedAt`. Treat thrown errors as unavailable data, never as zero.
