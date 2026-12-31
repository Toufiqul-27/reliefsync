import test from "node:test";
import assert from "node:assert/strict";
import { createCache } from "./cacheService.js";
import { fetchRainfallForecast, normalizeWeatherResponse } from "./weatherService.js";
import { fetchFloodStations, normalizeFloodStations } from "./floodService.js";

const weather = { hourly_units: { precipitation: "mm" }, hourly: { time: ["2026-12-31T00:00"], precipitation: [2.5] } };
test("normalizes forecast rainfall and marks it forecast", () => assert.equal(normalizeWeatherResponse(weather, { latitude: 25, longitude: 91 }).rainfall[0].dataType, "forecast"));
test("rejects invalid weather units and coordinates", async () => {
  assert.throws(() => normalizeWeatherResponse({ ...weather, hourly_units: { precipitation: "inch" } }, { latitude: 25, longitude: 91 }));
  await assert.rejects(fetchRainfallForecast({ latitude: 200, longitude: 91 }), /coordinates/);
});
test("uses stale cache on offline weather response", async () => {
  let now = 0; const cache = createCache({ now: () => now });
  const ok = async () => ({ ok: true, json: async () => weather });
  await fetchRainfallForecast({ latitude: 25, longitude: 91, fetchImpl: ok, cache }); now = 1000;
  const stale = await fetchRainfallForecast({ latitude: 25, longitude: 91, fetchImpl: async () => { throw new Error("offline"); }, cache });
  assert.equal(stale.stale, true);
});
test("normalizes missing flood measurements as null and rejects bad coordinates", () => {
  assert.equal(normalizeFloodStations([{ id: 1, name: "Station", latitude: 25, longitude: 91 }], "x")[0].waterLevelM, null);
  assert.throws(() => normalizeFloodStations([{ id: 1, name: "Bad", latitude: 95, longitude: 91 }], "x"), /coordinates/);
});
test("flood service fails closed without verified endpoint and timeout", async () => {
  await assert.rejects(fetchFloodStations(), /verified/);
  await assert.rejects(fetchFloodStations({ endpoint: "https://example.invalid", timeoutMs: 1,
    fetchImpl: (_, { signal }) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(Object.assign(new Error(), { name: "AbortError" })))) }), /timed out/);
});
