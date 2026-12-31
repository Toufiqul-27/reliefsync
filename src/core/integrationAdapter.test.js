import test from "node:test";
import assert from "node:assert/strict";
import { createIntegrationSnapshot } from "./integrationAdapter.js";

test("adapter returns explicit loading-safe unavailable envelopes", () => {
  const snapshot = createIntegrationSnapshot();
  assert.equal(snapshot.routing.status, "unavailable");
  assert.equal(snapshot.risk.data, null);
  assert.equal(snapshot.disclosures.population.includes("estimated"), true);
});

test("adapter preserves conservation and synthetic scenario disclosure", () => {
  const snapshot = createIntegrationSnapshot({ allocationInput: { inventory: [{ owner: "A", type: "Food", qty: 5 }], needs: [{ id: "n", qty: 4, allocated: 0, urgency: "Critical", type: "Food" }], organizations: [{ name: "A" }] } });
  assert.equal(snapshot.allocation.data.allocations[0].quantity, 4);
  assert.equal(snapshot.disclosures.scenarios, "synthetic planning scenario");
});
