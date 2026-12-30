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
    transportType: "Truck",
  },
  {
    name: "Haor Boat Network",
    place: "Tahirpur",
    position: [25.09, 91.18],
    transportType: "Boat",
  },
  {
    name: "Kushiyara Health Team",
    place: "Sylhet",
    position: [24.91, 91.86],
    transportType: "Boat",
  },
];
export const villages = [
  { name: "Lakshmipur", position: [25.12, 91.34], roadStatus: "open" },
  { name: "Joypur", position: [25.04, 91.23], roadStatus: "blocked" },
  { name: "Islampur", position: [25.08, 91.55], roadStatus: "open" },
  { name: "Rajnagar", position: [24.99, 91.46], roadStatus: "blocked" },
];
export const initial = {
  organizations,
  villages,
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
      sources: [
        { owner: organizations[0].name, quantity: 110, status: "planned" },
      ],
      urgency: "Normal",
      access: "Road",
    },
    {
      id: "n2",
      owner: "Joypur",
      type: "Food",
      qty: 90,
      allocated: 20,
      sources: [
        { owner: organizations[0].name, quantity: 20, status: "planned" },
      ],
      urgency: "Critical",
      access: "Boat required",
    },
    {
      id: "n3",
      owner: "Islampur",
      type: "Water",
      qty: 420,
      allocated: 220,
      sources: [
        { owner: organizations[0].name, quantity: 220, status: "planned" },
      ],
      urgency: "High",
      access: "Road",
    },
    {
      id: "n4",
      owner: "Rajnagar",
      type: "Medicine",
      qty: 60,
      allocated: 0,
      sources: [],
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
export function status(row) {
  return row.allocated >= row.qty
    ? "Fulfilled"
    : row.allocated === 0 ||
        (row.urgency === "Critical" && row.allocated < row.qty / 2)
      ? "Critical"
      : "Partial";
}
