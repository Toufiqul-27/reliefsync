import test from "node:test";
import assert from "node:assert/strict";
import { coverage, directions, position } from "./operations.js";

test("surplus, covered demand and missing observations have distinct labels", () => {
  assert.equal(coverage({ qty: 80, allocated: 110 }), "Excess allocation");
  assert.equal(coverage({ qty: 80, allocated: 80 }), "Fulfilled");
  assert.equal(coverage({ qty: 80, allocated: null }), "Unknown");
  assert.equal(coverage({ qty: 80, allocated: 0 }), "Critical shortage");
  assert.equal(coverage({ qty: 80, allocated: 32 }), "Partial coverage");
});

test("navigation accepts finite geographic coordinates, including zero", () => {
  for (const p of [
    [91, 0],
    [0, -181],
    [null, 0],
    ["25", 91],
    [25, Infinity],
    [],
  ]) {
    assert.equal(directions({ position: p }), null);
  }
  assert.equal(position(null), null);
  assert.equal(
    new URL(directions({ latitude: 0, longitude: 91.34 })).searchParams.get(
      "destination",
    ),
    "0,91.34",
  );
});
