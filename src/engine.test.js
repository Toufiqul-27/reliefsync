import test from "node:test";
import assert from "node:assert/strict";
import { planDistribution } from "./engine.js";
import { initial } from "./data.js";

const copy = () => structuredClone(initial);
const stock = (plan, org, type) =>
  plan.remainingStock.find((r) => r.owner === org && r.type === type)
    ?.quantity || 0;
const foodOrg = initial.organizations[0].name;
const boatOrg = initial.organizations[1].name;

test("baseline recommendations are calculated for every category, not a fixed fixture", () => {
  const data = copy(),
    before = structuredClone(data);
  const p = planDistribution(data);
  assert.deepEqual(p.recommendations, { n1: 80, n2: 90, n3: 420, n4: 60 });
  assert.equal(p.released[0].quantity, 30);
  assert.equal(p.shipments.filter((s) => s.reservedTrips).length, 2);
  assert.equal(stock(p, boatOrg, "Transport"), 10);
  assert.equal(stock(p, foodOrg, "Food"), 60);
  assert.deepEqual(data, before, "planner does not mutate inputs");
});

test("changed inventory changes decisions", () => {
  const data = copy();
  data.inventory.find((r) => r.type === "Food").qty = 0;
  const p = planDistribution(data);
  assert.equal(p.recommendations.n2, 50);
  assert.equal(p.recommendations.n1, 80);
  assert.equal(stock(p, foodOrg, "Food"), 0);
});

test("without available boat trips, blocked villages get no new shipment", () => {
  const data = copy();
  data.inventory.find((r) => r.type === "Transport").qty = 0;
  const p = planDistribution(data);
  assert.equal(p.recommendations.n2, 20);
  assert.equal(p.recommendations.n4, 0);
  assert.equal(p.recommendations.n3, 420);
  assert.ok(p.unresolved.some((r) => r.needId === "n2"));
});

test("boat capacity cannot be reserved twice", () => {
  const data = copy();
  data.inventory.find((r) => r.type === "Transport").qty = 1;
  const p = planDistribution(data);
  assert.equal(p.shipments.filter((r) => r.reservedTrips).length, 1);
  assert.equal(stock(p, boatOrg, "Transport"), 0);
  assert.equal(
    p.recommendations.n4,
    60,
    "highest proportional critical shortage first",
  );
  assert.equal(p.recommendations.n2, 20);
});

test("delivered excess is not reclaimed", () => {
  const data = copy();
  data.needs[0].sources[0].status = "delivered";
  data.inventory.find((r) => r.type === "Food").qty = 0;
  const p = planDistribution(data);
  assert.equal(p.recommendations.n1, 110);
  assert.equal(p.recommendations.n2, 20);
  assert.equal(p.released.length, 0);
});

test("unknown manually edited allocations cannot be reassigned", () => {
  const data = copy();
  data.needs[0].allocated = 120;
  data.inventory.find((r) => r.type === "Food").qty = 0;
  const p = planDistribution(data);
  assert.equal(p.recommendations.n1, 120);
  assert.equal(p.recommendations.n2, 20);
  assert.equal(p.released.length, 0);
});

test("critical needs are prioritized over normal needs with scarce stock", () => {
  const data = copy();
  data.needs = [
    {
      id: "normal",
      owner: "Lakshmipur",
      type: "Food",
      qty: 100,
      allocated: 0,
      urgency: "Normal",
      access: "Road",
      sources: [],
    },
    {
      id: "critical",
      owner: "Islampur",
      type: "Food",
      qty: 80,
      allocated: 0,
      urgency: "Critical",
      access: "Road",
      sources: [],
    },
  ];
  data.inventory.find((r) => r.type === "Food").qty = 90;
  const p = planDistribution(data);
  assert.deepEqual(p.recommendations, { normal: 10, critical: 80 });
});

test("resource categories are conserved and cannot offset each other", () => {
  const data = copy();
  data.inventory = data.inventory.filter((r) => r.type !== "Medicine");
  const p = planDistribution(data);
  assert.equal(p.recommendations.n4, 0);
  for (const r of p.remainingStock) assert.ok(r.quantity >= 0);
  for (const n of data.needs)
    assert.ok(p.recommendations[n.id] <= Math.max(n.qty, n.allocated));
});

test("transport need consumes trips and does not add a second trip reservation", () => {
  const data = copy();
  data.needs = [
    {
      id: "trips",
      owner: "Joypur",
      type: "Transport",
      qty: 10,
      allocated: 0,
      urgency: "Critical",
      access: "Boat required",
      sources: [],
    },
  ];
  const p = planDistribution(data);
  assert.equal(p.recommendations.trips, 10);
  assert.equal(p.shipments[0].reservedTrips, 0);
  assert.equal(stock(p, boatOrg, "Transport"), 2);
});

test("blocked road is respected even with a locally edited Road access value", () => {
  const data = copy();
  data.needs[1].access = "Road";
  data.inventory.find((r) => r.type === "Transport").qty = 0;
  assert.equal(planDistribution(data).recommendations.n2, 20);
});

test("no demand and no inventory are valid empty inputs", () => {
  const p = planDistribution({
    needs: [],
    inventory: [],
    organizations: [],
    villages: [],
  });
  assert.deepEqual(p.recommendations, {});
  assert.deepEqual(p.shipments, []);
});

test("available plus existing stock is conserved, including reserved boat trips", () => {
  const data = copy();
  for (let i = 0; i <= 12; i++) {
    data.inventory.find((r) => r.type === "Transport").qty = i;
    data.inventory.find((r) => r.type === "Food").qty = i * 11;
    const plan = planDistribution(data);
    for (const type of ["Food", "Water", "Medicine", "Transport"]) {
      const original =
        data.inventory
          .filter((r) => r.type === type)
          .reduce((sum, r) => sum + r.qty, 0) +
        data.needs
          .filter((n) => n.type === type)
          .reduce((sum, n) => sum + n.allocated, 0);
      const remaining = plan.remainingStock
        .filter((r) => r.type === type)
        .reduce((sum, r) => sum + r.quantity, 0);
      const recommended = data.needs
        .filter((n) => n.type === type)
        .reduce((sum, n) => sum + plan.recommendations[n.id], 0);
      const reserved =
        type === "Transport"
          ? plan.shipments.reduce((sum, s) => sum + s.reservedTrips, 0)
          : 0;
      assert.equal(
        original,
        remaining + recommended + reserved,
        "conservation for " + type,
      );
    }
  }
});
