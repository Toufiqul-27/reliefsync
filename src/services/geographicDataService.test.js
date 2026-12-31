import test from "node:test";
import assert from "node:assert/strict";
import { searchLocations, nearestFacilities, summarizePopulation } from "./geographicDataService.js";

test("location search supports English and Bengali fields without inventing records", () => { const rows = [{ id: "1", name: "Sylhet", nameBn: "সিলেট", position: [24.9, 91.8], tags: {} }]; assert.equal(searchLocations(rows, "syl").length, 1); assert.equal(searchLocations(rows, "সিলে").length, 1); assert.equal(searchLocations(rows, "missing").length, 0); });
test("facility proximity rejects invalid coordinates and sorts actual points", () => { const rows = [{ id: "far", position: [25, 91], name: "far" }, { id: "near", position: [25.001, 91], name: "near" }]; assert.equal(nearestFacilities(rows, [25, 91], 1)[0].id, "far"); assert.deepEqual(nearestFacilities(rows, [95, 91]), []); });
test("population summaries remain estimates and do not become demand", () => { const result = summarizePopulation([{ id: "a", populationEstimate: 10 }, { id: "b", populationEstimate: 20 }], [{ id: "a", childrenUnder5: 2, adults65Plus: 1 }]); assert.equal(result.estimatedPopulation, 30); assert.equal(result.demandConversion, "disabled"); });
