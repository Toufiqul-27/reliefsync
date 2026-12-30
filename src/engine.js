// Deterministic, constraint-aware planning for one editable demo workspace.
// Quantities are not interchangeable across resource categories.
const urgency = { Critical: 0, High: 1, Normal: 2 };
const key = (owner, type) => JSON.stringify([owner, type]);
const qty = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0);

function mode(org) {
  const value = (org?.transportType || "").toLowerCase();
  return {
    road: /truck|road|both/.test(value),
    boat: /boat|both/.test(value),
  };
}

function distance(a, b) {
  if (!a?.position || !b?.position) return Infinity;
  const rad = Math.PI / 180;
  const [lat1, lon1] = a.position;
  const [lat2, lon2] = b.position;
  const h =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) *
      Math.cos(lat2 * rad) *
      Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}

function compareDistance(a, b, village) {
  const d = distance(a, village) - distance(b, village);
  return !Number.isNaN(d) && d !== 0 ? d : a.name.localeCompare(b.name);
}

export function planDistribution(data) {
  const organizations = data.organizations || [];
  const villages = data.villages || [];
  const orgByName = new Map(organizations.map((o) => [o.name, o]));
  const villageByName = new Map(villages.map((v) => [v.name, v]));
  const stock = new Map();
  const recommendations = Object.fromEntries(
    data.needs.map((n) => [n.id, qty(n.allocated)]),
  );
  const released = [],
    shipments = [],
    unresolved = [];
  const get = (owner, type) => stock.get(key(owner, type)) || 0;
  const add = (owner, type, amount) =>
    stock.set(key(owner, type), get(owner, type) + amount);

  for (const r of data.inventory) {
    if (orgByName.has(r.owner)) add(r.owner, r.type, qty(r.qty));
  }

  // Reclaim only the excess portion of traceable, not-yet-dispatched allocations.
  // An edited aggregate with unknown provenance is deliberately not reallocated.
  for (const n of data.needs) {
    let excess = Math.max(0, recommendations[n.id] - qty(n.qty));
    const sources = n.sources || [];
    const traceable =
      sources.reduce((sum, source) => sum + qty(source.quantity), 0) ===
      recommendations[n.id];
    if (!traceable || !excess) continue;
    const planned = sources
      .filter((s) => s.status === "planned" && orgByName.has(s.owner))
      .sort((a, b) => a.owner.localeCompare(b.owner));
    for (const source of planned) {
      const amount = Math.min(excess, qty(source.quantity));
      if (!amount) continue;
      recommendations[n.id] -= amount;
      excess -= amount;
      add(source.owner, n.type, amount);
      released.push({
        needId: n.id,
        village: n.owner,
        source: source.owner,
        type: n.type,
        quantity: amount,
      });
    }
  }

  // Higher urgency first; then higher proportional shortage, then stable ID.
  const ordered = [...data.needs].sort(
    (a, b) =>
      (urgency[a.urgency] ?? 3) - (urgency[b.urgency] ?? 3) ||
      Math.max(0, b.qty - recommendations[b.id]) / Math.max(1, b.qty) -
        Math.max(0, a.qty - recommendations[a.id]) / Math.max(1, a.qty) ||
      String(a.id).localeCompare(String(b.id)),
  );
  for (const n of ordered) {
    const village = villageByName.get(n.owner);
    const boat =
      n.access === "Boat required" || village?.roadStatus === "blocked";
    const access = boat ? "Boat required" : n.access || "Road";
    let unmet = Math.max(0, qty(n.qty) - recommendations[n.id]);
    const suppliers = organizations
      .filter((o) => get(o.name, n.type) > 0)
      .sort((a, b) => compareDistance(a, b, village));
    for (const supplier of suppliers) {
      if (!unmet) break;
      let partner = null;
      if (n.type === "Transport") {
        // A transport need consumes a recorded trip directly.
        if (!(boat ? mode(supplier).boat : mode(supplier).road)) continue;
      } else if (boat) {
        // One available boat trip is reserved per proposed shipment. Capacity,
        // route and weather are unknown and require human verification.
        const providers = organizations
          .filter((o) => mode(o).boat && get(o.name, "Transport") > 0)
          .sort((a, b) =>
            a.name === supplier.name
              ? -1
              : b.name === supplier.name
                ? 1
                : compareDistance(a, b, village),
          );
        partner = providers[0];
        if (!partner) continue;
      } else if (!mode(supplier).road) {
        continue;
      }
      const amount = Math.min(unmet, get(supplier.name, n.type));
      if (!amount) continue;
      add(supplier.name, n.type, -amount);
      if (partner) add(partner.name, "Transport", -1);
      recommendations[n.id] += amount;
      unmet -= amount;
      shipments.push({
        id: JSON.stringify([n.id, supplier.name, partner?.name || "direct"]),
        needId: n.id,
        village: n.owner,
        type: n.type,
        quantity: amount,
        source: supplier.name,
        partner: partner?.name || null,
        reservedTrips: partner ? 1 : 0,
        access,
        urgency: n.urgency,
      });
    }
    if (unmet)
      unresolved.push({
        needId: n.id,
        village: n.owner,
        type: n.type,
        quantity: unmet,
        reason: boat
          ? "Insufficient stock or recorded boat-trip capacity"
          : "Insufficient compatible road-access stock",
      });
  }
  return {
    recommendations,
    released,
    shipments,
    unresolved,
    remainingStock: [...stock.entries()].map(([k, quantity]) => {
      const [owner, type] = JSON.parse(k);
      return { owner, type, quantity };
    }),
  };
}
