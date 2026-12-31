export function haversineKm(a, b) {
  const r = Math.PI / 180; const dLat = (b[0] - a[0]) * r; const dLon = (b[1] - a[1]) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}
export function nearestNode(nodes, position, maxDistanceKm = Infinity) {
  if (!Array.isArray(position) || position.length !== 2 || !Number.isFinite(position[0]) || !Number.isFinite(position[1]) || position[0] < -90 || position[0] > 90 || position[1] < -180 || position[1] > 180) throw new Error("Invalid coordinates");
  let best = null;
  for (const [id, node] of nodes) { const distanceKm = haversineKm(position, node.position); if ((!best || distanceKm < best.distanceKm) && distanceKm <= maxDistanceKm) best = { id, distanceKm }; }
  return best;
}
