import { modules } from "./modules.js";
import { panels, roles } from "./access.js";

const district = "Kurigram",
  org = "Northbank Relief",
  mission = "Shelter resupply";
const time = "2026-08-14 09:30 UTC";
const data = {
  overview: [
    ["Registered organizations", 2, "Directory"],
    ["Verified organizations", 1, "Directory"],
    ["Pending verification requests", 5, "Review queue"],
    ["Active relief missions", 1, "Field operations"],
    ["Unresolved incidents", 1, "Field operations"],
    ["Available food", 120, "Food packs"],
    ["Food shortage", 40, "Food packs"],
    ["Active partnerships", 1, "Coordination"],
    ["API availability", "Unavailable", "Service monitoring"],
    ["Recent administrative activity", "Organization verified", org],
  ],
  users: roles.map((role, i) => [
    [
      "Nadia Ali",
      "Amin Karim",
      "Runa Ahmed",
      "Mina Islam",
      "Hasan Khan",
      "Samira Haque",
    ][i],
    role,
    i === 5 ? "Suspended" : "Active",
    org,
  ]),
  organizations: [
    [
      org,
      "NGO",
      "Verified",
      "Active",
      district,
      "120 food packs",
      mission,
      "Boat transfer",
    ],
    [
      "Char Volunteers",
      "Volunteer organization",
      "Pending",
      "Active",
      district,
      "2 boats",
      mission,
      "Boat transfer",
    ],
  ],
  disasters: [
    [
      "Road inundation",
      district,
      "Chilmari",
      "Reported",
      "Road access restricted",
      "Seasonal flooding",
      mission,
      "40 food packs",
      "Unavailable",
    ],
  ],
  missions: [[mission, org, district, "Active", "120 food packs", "Boat"]],
  partnerships: [
    [
      "Boat transfer",
      org,
      mission,
      "Active",
      "2 boat trips",
      "Reservation requested",
    ],
  ],
  analytics: [
    ["Food", 120, 40, "packs", district],
    ["Transport", 2, 0, "boat trips", district],
  ],
  "system-health": ["Weather", "River discharge", "Database"].map((name) => [
    name,
    "Unavailable",
    null,
    "Missing",
    "No service observation in this preview",
  ]),
  "audit-logs": [
    [
      "Nadia Ali",
      "Organization verified",
      org,
      time,
      "Under Review",
      "Verified",
      "Registration reviewed",
    ],
  ],
  settings: [
    ["Resource categories", "Food, Water, Transport"],
    ["Urgency levels", "Normal, High, Critical"],
    ["Verification requirements", "Reviewer assessment"],
    ["Optimization policy", "Urgency first"],
    ["Notification preferences", "In-app"],
    ["Emergency response mode", "Standard response"],
  ].map(([name, value]) => [name, value, "Platform"]),
  verifications: [
    "NGO registration",
    "Volunteer organization",
    "Relief demand",
    "Resource availability",
    "Road blockage",
    "Emergency shelter",
    "Incident report",
    "Individual volunteer",
  ].map((type, i) => [
    org,
    type,
    district,
    i % 2 ? "Normal" : "High",
    i < 5 ? "Pending" : "Under Review",
    "Chilmari",
    time,
    "Field team statement received",
    "Awaiting second review",
  ]),
  incidents: [
    [
      "Road inundation",
      "High",
      district,
      "Reported",
      "Open",
      "Similar location in R-01",
      "Field team statement",
      "Reported by coordinator",
      "Awaiting assessment",
    ],
  ],
  reports: [
    "Duplicate relief request",
    "Conflicting inventory",
    "Suspicious submission",
    "Repeated incident",
    "Duplicate reservation",
    "Potential abuse",
  ].map((label) => [
    label,
    org,
    "Open",
    "Submission V-01",
    "Overlapping submission details",
    "Awaiting review",
  ]),
  disputes: [
    [
      "Boat transfer",
      org + " / Char Volunteers",
      mission,
      "Open",
      "Dispatch requested",
      "2 boat trips",
      "Dispatch summary",
      "Coordinator requested a revised arrival time",
      "Awaiting review",
    ],
  ],
};
data.history = data["audit-logs"];

export function fixture(route) {
  const key = route.module || "overview";
  const schema = modules[key];
  const values =
    !route.module && route.area === "moderator"
      ? [
          ["Awaiting verification", 5, "Review queue"],
          ["Under review", 3, "Review queue"],
          ["Open incidents", 1, "Field operations"],
          ["Flagged reports", 6, "Review queue"],
          ["Partnership disputes", 1, "Coordination"],
        ]
      : data[key];
  const rows = values.map((values, i) => ({
    id: key.slice(0, 3).toUpperCase() + "-" + (i + 1),
    version: 1,
    ...Object.fromEntries(
      [...schema.columns, ...(schema.details || [])].map((field, j) => [
        field === "Status" ? "status" : field,
        values[j],
      ]),
    ),
    ...(["disasters", "incidents"].includes(key)
      ? { position: [25.58, 89.67], shortageQuantity: 40 }
      : {}),
  }));
  return {
    rows,
    asOf: time,
    validUntil: "2099-01-01",
    canExport: key === "audit-logs",
  };
}

export function previewIdentity(area) {
  const session = {
    id: "preview",
    role: area === "admin" ? roles[0] : roles[1],
    permissions: [],
  };
  for (const key of Object.keys(panels[area])) {
    for (const verb of ["read", "write"])
      session.permissions.push([area, key || "overview", verb].join("."));
  }
  return session;
}
