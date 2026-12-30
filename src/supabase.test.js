import test from "node:test";
import assert from "node:assert/strict";
import { fetchDemo, normalizeDemo } from "./supabase.js";

const rows = {
  organizations: [
    {
      id: "o",
      name: "Org",
      place: "Demo",
      latitude: 25,
      longitude: 91,
      transport_type: "Truck",
    },
  ],
  villages: [
    {
      id: "v",
      name: "Village",
      latitude: 25,
      longitude: 91,
      road_status: "open",
    },
  ],
  resources: [
    { id: "r", organization_id: "o", resource_type: "Food", quantity: 80 },
  ],
  needs: [
    {
      id: "n",
      village_id: "v",
      resource_type: "Food",
      required_quantity: 50,
      priority: "Critical",
      access: "Road",
    },
  ],
  allocations: [
    {
      id: "a",
      organization_id: "o",
      village_id: "v",
      resource_type: "Food",
      quantity: 20,
      status: "planned",
    },
  ],
};

test("joins Supabase IDs and preserves allocation provenance", () => {
  const result = normalizeDemo(rows);
  assert.equal(result.inventory[0].owner, "Org");
  assert.equal(result.needs[0].allocated, 20);
  assert.deepEqual(result.needs[0].sources, [
    { owner: "Org", quantity: 20, status: "planned" },
  ]);
  assert.equal(result.organizations[0].transportType, "Truck");
});

test("fetches all five tables using only public row filter and key", async () => {
  const calls = [];
  const result = await fetchDemo({
    env: {VITE_SUPABASE_URL:"https://example.com", VITE_SUPABASE_PUBLISHABLE_KEY:"sb_publishable_test"},
    fetchImpl: async (url, options) => {
      const parsed = new URL(url);
      const table = parsed.pathname.split("/").at(-1);
      calls.push(table);
      assert.equal(parsed.searchParams.get("is_demo"), "eq.true");
      assert.match(options.headers.apikey, /^sb_publishable_/);
      assert.equal(options.headers.Authorization, undefined);
      return { ok: true, json: async () => rows[table] };
    },
  });
  assert.equal(calls.length, 5);
  assert.equal(result.needs.length, 1);
});

test("failure rejects instead of pretending the connection succeeded", async () => {
  await assert.rejects(
    fetchDemo({ env: {VITE_SUPABASE_URL:"https://example.com", VITE_SUPABASE_PUBLISHABLE_KEY:"sb_publishable_test"}, fetchImpl: async () => ({ ok: false, status: 403 }) }),
    /HTTP 403/,
  );
});

test("partial or secret configuration is rejected without network calls", async () => {
  await assert.rejects(
    fetchDemo({ env: { VITE_SUPABASE_URL: "https://example.com" } }),
    /both/,
  );
  await assert.rejects(
    fetchDemo({
      env: {
        VITE_SUPABASE_URL: "https://example.com",
        VITE_SUPABASE_PUBLISHABLE_KEY: "sb_secret_bad",
      },
    }),
    /publishable/,
  );
});
