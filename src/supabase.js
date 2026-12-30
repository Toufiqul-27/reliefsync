// The publishable key is deliberately public: RLS allows only fictional demo rows
// and anonymous writes are denied. Never use a secret or service-role key here.
const demoUrl = "https://frdxxmledqffstchjcxx.supabase.co";
const demoKey = "sb_publishable_ZrMQgkB1PEc6Ac6wRiyY7g_OBDHHtBo";

export function normalizeDemo({
  organizations,
  villages,
  resources,
  needs,
  allocations,
}) {
  const orgs = organizations.map((o) => ({
    id: o.id,
    name: o.name,
    place: o.place || "",
    position: [o.latitude, o.longitude],
    transportType: o.transport_type,
  }));
  const places = villages.map((v) => ({
    id: v.id,
    name: v.name,
    position: [v.latitude, v.longitude],
    roadStatus: v.road_status,
  }));
  const orgNames = new Map(orgs.map((o) => [o.id, o.name]));
  const villageNames = new Map(places.map((v) => [v.id, v.name]));
  const required = (map, id) => {
    if (!map.has(id))
      throw new Error("Demo data contains an unknown reference");
    return map.get(id);
  };
  return {
    organizations: orgs,
    villages: places,
    inventory: resources.map((r) => ({
      id: r.id,
      owner: required(orgNames, r.organization_id),
      type: r.resource_type,
      qty: r.quantity,
    })),
    needs: needs.map((n) => {
      const sources = allocations
        .filter(
          (a) =>
            a.village_id === n.village_id &&
            a.resource_type === n.resource_type,
        )
        .map((a) => ({
          owner: required(orgNames, a.organization_id),
          quantity: a.quantity,
          status: a.status,
        }));
      return {
        id: n.id,
        owner: required(villageNames, n.village_id),
        type: n.resource_type,
        qty: n.required_quantity,
        allocated: sources.reduce((sum, a) => sum + a.quantity, 0),
        urgency: n.priority,
        access: n.access,
        sources,
      };
    }),
    requests: [],
    activity: [],
  };
}

const columns = {
  organizations: "id,name,place,latitude,longitude,transport_type",
  villages: "id,name,latitude,longitude,road_status",
  resources: "id,organization_id,resource_type,quantity",
  needs: "id,village_id,resource_type,required_quantity,priority,access",
  allocations: "id,organization_id,village_id,resource_type,quantity,status",
};

export async function fetchDemo({
  fetchImpl = globalThis.fetch,
  env = import.meta.env || {},
  signal,
} = {}) {
  const configuredUrl = env.VITE_SUPABASE_URL;
  const configuredKey = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (Boolean(configuredUrl) !== Boolean(configuredKey)) {
    throw new Error(
      "Set both Supabase public environment variables or neither.",
    );
  }
  const url = (configuredUrl || demoUrl).replace(/\/$/, "");
  const apiKey = configuredKey || demoKey;
  if (!url.startsWith("https://") || !apiKey.startsWith("sb_publishable_")) {
    throw new Error("An HTTPS URL and publishable key are required.");
  }
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  else signal?.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, 10000);
  try {
    const rows = await Promise.all(
      Object.entries(columns).map(async ([table, select]) => {
        const query = new URLSearchParams({
          select,
          is_demo: "eq.true",
          order: "id.asc",
        });
        const response = await fetchImpl(
          url + "/rest/v1/" + table + "?" + query,
          {
            headers: { apikey: apiKey, Accept: "application/json" },
            signal: controller.signal,
          },
        );
        if (!response.ok)
          throw new Error(table + " returned HTTP " + response.status);
        const result = await response.json();
        if (!Array.isArray(result))
          throw new Error(table + " did not return rows");
        return [table, result];
      }),
    );
    const normalized = normalizeDemo(Object.fromEntries(rows));
    if (
      !normalized.organizations.length ||
      !normalized.villages.length ||
      !normalized.needs.length
    ) {
      throw new Error("Supabase demo dataset is empty");
    }
    if (
      normalized.organizations
        .concat(normalized.villages)
        .some((x) => !x.position.every(Number.isFinite))
    ) {
      throw new Error("Invalid demo coordinates");
    }
    return normalized;
  } finally {
    clearTimeout(timer);
    controller.abort();
    signal?.removeEventListener("abort", abort);
  }
}
