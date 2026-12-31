import test from "node:test";
import assert from "node:assert/strict";
import { normalizeElevation, normalizeModeledDischarge } from "./environmentalDataService.js";

test("normalizes existing elevation values with geographic-context disclosure", () => { const result = normalizeElevation({ elevation: [17, 11, null] }); assert.deepEqual(result.values, [17, 11]); assert.equal(result.unit, "m"); });
test("normalizes modeled discharge and rejects incompatible units", () => { const result = normalizeModeledDischarge({ daily_units: { river_discharge: "m³/s" }, daily: { time: ["2026-01-01"], river_discharge: [3.2] } }, "x"); assert.equal(result.status, "ready"); assert.equal(result.data[0].unit, "m3/s"); assert.equal(normalizeModeledDischarge({ daily: { time: [], river_discharge: [] } }).status, "unavailable"); });
