import test from "node:test";
import assert from "node:assert/strict";
import { metrics, initial, status } from "./data.js";
import { planDistribution } from "./engine.js";

test("excess cannot offset a shortage in another village until it is reallocated", () => {
  const food = initial.needs.filter((r) => r.type === "Food");
  assert.deepEqual(metrics(food), {
    demand: 170,
    fulfilled: 100,
    excess: 30,
    unmet: 70,
    coverage: 59,
  });
  const plan = planDistribution(initial);
  const after = metrics(
    food.map((r) => ({ ...r, allocated: plan.recommendations[r.id] })),
  );
  assert.deepEqual(after, {
    demand: 170,
    fulfilled: 170,
    excess: 0,
    unmet: 0,
    coverage: 100,
  });
});
test("empty demand and critical status", () => {
  assert.equal(metrics([]).coverage, null);
  assert.equal(status(initial.needs[1]), "Critical");
});
