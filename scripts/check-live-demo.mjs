// Opt-in smoke check against the live, read-only synthetic Supabase data.
import assert from "node:assert/strict";
import { fetchDemo } from "../src/supabase.js";
import { planDistribution } from "../src/engine.js";
import { categories, metrics } from "../src/data.js";

const data = await fetchDemo({
  env: {
    VITE_SUPABASE_URL: process.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  },
});
assert.ok(
  data.organizations.length && data.villages.length && data.needs.length,
);
const plan = planDistribution(data);
assert.ok(plan.remainingStock.every((r) => r.quantity >= 0));
console.log("Live Supabase demo rows:", {
  organizations: data.organizations.length,
  villages: data.villages.length,
  resources: data.inventory.length,
  needs: data.needs.length,
  allocations: data.needs.reduce((sum, n) => sum + n.sources.length, 0),
});
for (const type of categories) {
  const rows = data.needs.filter((n) => n.type === type);
  console.log(
    type,
    "before:",
    metrics(rows),
    "recommended:",
    metrics(rows.map((n) => ({ ...n, allocated: plan.recommendations[n.id] }))),
  );
}
console.log("Live demo REST and dynamic planner passed.");
