import test from "node:test";
import assert from "node:assert/strict";
import { metrics, fixture, compatible, initial, status } from "./data.js";
test("excess cannot offset a shortage in another village", () => {
  const food = initial.needs.filter((r) => r.type === "Food");
  assert.deepEqual(metrics(food), {
    demand: 170,
    fulfilled: 100,
    excess: 30,
    unmet: 70,
    coverage: 59,
  });
  const after = metrics(food.map((r) => ({ ...r, allocated: fixture[r.id] })));
  assert.equal(after.fulfilled, 130);
  assert.equal(after.excess, 0);
});
test("empty demand and changed fixture inputs", () => {
  assert.equal(metrics([]).coverage, null);
  assert.equal(compatible([]), false);
  assert.equal(compatible(initial.needs), true);
  assert.equal(status(initial.needs[1]), "Critical");
});
