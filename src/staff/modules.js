// Field names are the display-safe projection shared with the staff gateway.
export const modules = {
  overview: { columns: ["Indicator", "Value", "Scope"], details: ["Updated"] },
  users: {
    columns: ["Name", "Role", "Status", "Organization"],
    filters: ["Role", "Status"],
  },
  organizations: {
    columns: ["Organization", "Type", "Verification", "Status"],
    filters: ["Verification", "Status"],
    details: [
      "District",
      "Inventory",
      "Mission history",
      "Partnership history",
    ],
  },
  disasters: {
    columns: ["Incident", "District", "Upazila", "Status", "Transport"],
    filters: ["District", "Upazila"],
    details: ["Disaster", "Active mission", "Shortage", "Announcement"],
  },
  missions: {
    columns: ["Mission", "Organization", "District", "Status"],
    filters: ["District", "Status"],
    details: ["Resources", "Transport"],
  },
  partnerships: {
    columns: ["Partnership", "Organization", "Mission", "Status"],
    filters: ["Status"],
    details: ["Reservations", "History"],
  },
  analytics: {
    columns: ["Category", "Available", "Shortage", "Unit"],
    details: ["District"],
  },
  "system-health": {
    columns: ["Service", "Status", "Last sync", "Freshness"],
    details: ["Observation"],
    filters: ["Status"],
  },
  "audit-logs": {
    columns: ["Actor", "Action", "Target", "Timestamp"],
    details: ["Before", "After", "Reason"],
    filters: ["Action"],
  },
  settings: {
    columns: ["Setting", "Value", "Scope"],
    details: ["Description"],
  },
  verifications: {
    columns: ["Organization", "Category", "District", "Priority", "Status"],
    filters: ["Category", "Priority", "Status"],
    details: ["Location", "Submitted", "Evidence", "Reviewer notes"],
  },
  incidents: {
    columns: ["Incident", "Severity", "District", "Verification", "Status"],
    filters: ["Severity", "District", "Verification"],
    details: ["Duplicate indicator", "Evidence", "History", "Resolution notes"],
  },
  reports: {
    columns: ["Review suggestion", "Organization", "Status"],
    filters: ["Review suggestion", "Status"],
    details: ["Related records", "Evidence", "Reviewer notes"],
  },
  disputes: {
    columns: ["Partnership", "Organizations", "Mission", "Status"],
    filters: ["Status"],
    details: [
      "Mission history",
      "Reservations",
      "Evidence",
      "Communication",
      "Resolution notes",
    ],
  },
};
modules.history = modules["audit-logs"];

export function field(row, label) {
  const key = label === "Status" ? "status" : label;
  const value = row[key];
  return ["string", "number"].includes(typeof value) && value !== ""
    ? String(value)
    : "Unavailable";
}

export function filterRows(rows, schema, query, selections) {
  const search = query.trim().toLowerCase();
  return rows.filter(
    (row) =>
      Object.entries(selections).every(
        ([key, value]) => !value || field(row, key) === value,
      ) &&
      [row.id, ...schema.columns.map((key) => field(row, key))]
        .join(" ")
        .toLowerCase()
        .includes(search),
  );
}
