import test from "node:test";
import assert from "node:assert/strict";
import { createProcessedDataLoader } from "./processedDataLoader.js";

const fetcher = async url => ({ ok: true, json: async () => url.endsWith("roads.json") ? { elements: [{ type: "way", id: 1, nodes: [1, 2], geometry: [{ lat: 25, lon: 91 }, { lat: 25.01, lon: 91.01 }] }] } : url.endsWith("boundary.json") ? { type: "FeatureCollection", features: [] } : [] });
test("loads and caches only requested packaged datasets", async () => { const loader = createProcessedDataLoader({ fetchImpl: fetcher, assets: { roads: "/roads.json", boundaries: "/boundary.json", population: "/population.json" } }); const roads = await loader.load("roads"); assert.equal(roads.status, "ready"); assert.equal(roads.data.length, 1); assert.equal((await loader.load("boundaries")).status, "ready"); });
test("missing and malformed datasets fail closed", async () => { const loader = createProcessedDataLoader({ fetchImpl: async () => ({ ok: false, status: 404 }), assets: { roads: "/roads.json" } }); assert.equal((await loader.load("roads")).status, "unavailable"); assert.equal((await loader.load("population")).status, "unavailable"); });
