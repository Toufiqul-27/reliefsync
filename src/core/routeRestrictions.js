const FALSE = new Set(["no", "private", "customers", "agricultural", "forestry", "emergency"]);
export function canUseRoad(tags = {}) { return !FALSE.has(String(tags.access || tags.vehicle || tags.motor_vehicle || "").toLowerCase()); }
export function directionsFor(tags = {}) {
  const one = String(tags.oneway ?? "").toLowerCase();
  if (!canUseRoad(tags)) return [];
  if (one === "-1" || one === "reverse") return [-1];
  if (["yes", "true", "1"].includes(one)) return [1];
  return [1, -1];
}
