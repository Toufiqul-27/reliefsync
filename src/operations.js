import { status } from "./data.js";

export const states = {
  "Critical shortage": ["!", "#a42e36"],
  "Partial coverage": ["◐", "#855800"],
  "Excess allocation": ["+", "#7043a1"],
  Fulfilled: ["✓", "#087357"],
  Organization: ["◆", "#265b80"],
  Unknown: ["?", "#526171"],
};
export function coverage(row) {
  if (
    !row ||
    !Number.isFinite(row.qty) ||
    !Number.isFinite(row.allocated) ||
    row.qty <= 0 ||
    row.allocated < 0
  )
    return "Unknown";
  if (row.allocated > row.qty) return "Excess allocation";
  return {
    Critical: "Critical shortage",
    Partial: "Partial coverage",
    Fulfilled: "Fulfilled",
  }[status(row)];
}
export function position(location) {
  const point = location?.position ?? [location?.latitude, location?.longitude];
  return Array.isArray(point) &&
    point.length === 2 &&
    point.every(Number.isFinite) &&
    Math.abs(point[0]) <= 90 &&
    Math.abs(point[1]) <= 180
    ? point
    : null;
}
export function directions(location) {
  const point = position(location);
  return point
    ? "https://www.google.com/maps/dir/?" +
        new URLSearchParams({ api: "1", destination: point.join(",") })
    : null;
}
export function dateLabel(value) {
  const date = value && new Date(value);
  return date && Number.isFinite(date.getTime())
    ? date.toLocaleString()
    : "Unavailable";
}
export const partners = (plan) =>
  plan.shipments.filter((s) => s.partner && s.partner !== s.source);
