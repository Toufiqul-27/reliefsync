export const categories = ["Food", "Water", "Medicine", "Transport"];
export const units = {
  Food: "kits",
  Water: "litres",
  Medicine: "packs",
  Transport: "trips",
};
export const organizations = [
  {
    name: "Surma Relief Collective",
    place: "Sunamganj",
    position: [25.07, 91.4],
  },
  { name: "Haor Boat Network", place: "Tahirpur", position: [25.09, 91.18] },
  { name: "Kushiyara Health Team", place: "Sylhet", position: [24.91, 91.86] },
];
export const villages = [
  { name: "Lakshmipur", position: [25.12, 91.34] },
  { name: "Joypur", position: [25.04, 91.23] },
  { name: "Islampur", position: [25.08, 91.55] },
  { name: "Rajnagar", position: [24.99, 91.46] },
];
export const initial = {
  inventory: [
    { id: "r1", owner: organizations[0].name, type: "Food", qty: 100 },
    { id: "r2", owner: organizations[0].name, type: "Water", qty: 240 },
    { id: "r3", owner: organizations[1].name, type: "Transport", qty: 12 },
    { id: "r4", owner: organizations[2].name, type: "Medicine", qty: 65 },
  ],
  needs: [
    {
      id: "n1",
      owner: "Lakshmipur",
      type: "Food",
      qty: 80,
      allocated: 110,
      urgency: "Normal",
      access: "Road",
    },
    {
      id: "n2",
      owner: "Joypur",
      type: "Food",
      qty: 90,
      allocated: 20,
      urgency: "Critical",
      access: "Boat required",
    },
    {
      id: "n3",
      owner: "Islampur",
      type: "Water",
      qty: 420,
      allocated: 220,
      urgency: "High",
      access: "Road",
    },
    {
      id: "n4",
      owner: "Rajnagar",
      type: "Medicine",
      qty: 60,
      allocated: 0,
      urgency: "Critical",
      access: "Boat required",
    },
  ],
  requests: [],
  activity: [],
};
export function metrics(rows) {
  const demand = rows.reduce((sum, r) => sum + r.qty, 0);
  const fulfilled = rows.reduce(
    (sum, r) => sum + Math.min(r.qty, r.allocated),
    0,
  );
  const excess = rows.reduce(
    (sum, r) => sum + Math.max(0, r.allocated - r.qty),
    0,
  );
  return {
    demand,
    fulfilled,
    unmet: demand - fulfilled,
    excess,
    coverage: demand ? Math.round((100 * fulfilled) / demand) : null,
  };
}
// Fixed demonstration output supplied alongside the initial fixture.
export const fixture = { n1: 80, n2: 50, n3: 220, n4: 0 };
export function compatible(rows) {
  return JSON.stringify(rows) === JSON.stringify(initial.needs);
}
export function status(row) {
  return row.allocated >= row.qty
    ? "Fulfilled"
    : row.allocated === 0 ||
        (row.urgency === "Critical" && row.allocated < row.qty / 2)
      ? "Critical"
      : "Partial";
}
