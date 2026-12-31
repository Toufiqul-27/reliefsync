export const roles = [
  "Super Admin",
  "Moderator",
  "NGO Admin",
  "Volunteer Coordinator",
  "Field Reporter",
  "Public User",
];

const sharedOperations = {
  verifications: "Verification queue",
  reports: "Duplicate, fraud and abuse review",
  disputes: "Partnership disputes",
  missions: "Mission monitoring",
};

export const panels = {
  admin: {
    "": "System overview",
    users: "Users and roles",
    organizations: "Organizations",
    disasters: "Disaster operations",
    ...sharedOperations,
    partnerships: "Partnerships",
    analytics: "Resource analytics",
    "system-health": "System health",
    "audit-logs": "Audit logs",
    settings: "System configuration",
  },
  moderator: {
    "": "Moderation overview",
    ...sharedOperations,
    incidents: "Incident management",
    history: "Review history",
  },
};

export function staffRoute(hash, development = false) {
  const path = hash.replace(/^#\/?/, "").replace(/\/$/, "");
  const preview = development && path.startsWith("preview/");
  const [area, module = "", ...extra] = (preview ? path.slice(8) : path).split(
    "/",
  );
  if (!["admin", "moderator"].includes(area)) return null;
  const title =
    !extra.length && Object.hasOwn(panels[area], module)
      ? panels[area][module]
      : null;
  return {
    area,
    module,
    title,
    preview,
    path,
    permission: area + "." + (module || "overview") + ".read",
  };
}

export function permitted(session, route, permission = route.permission) {
  const matchesRole =
    session?.role === "Super Admin" ||
    (session?.role === "Moderator" && route.area === "moderator");
  return Boolean(
    route.title && matchesRole && session.permissions?.includes(permission),
  );
}

export function navigation(session, area) {
  return Object.keys(panels[area])
    .map((key) => staffRoute("#" + area + "/" + key))
    .filter((route) => permitted(session, route));
}

export const transitions = {
  Pending: ["Under Review", "Escalated"],
  "Under Review": [
    "More Information Required",
    "Verified",
    "Rejected",
    "Escalated",
  ],
  "More Information Required": ["Under Review", "Escalated"],
  Escalated: ["Under Review"],
  Verified: [],
  Rejected: [],
};

export function actionsFor(route, row, session) {
  if (!permitted(session, route, route.area + "." + route.module + ".write"))
    return [];
  switch (route.module) {
    case "users":
      if (session.id === row.id) return [];
      return [
        "Assign role",
        row.status === "Suspended" ? "Restore" : "Suspend",
      ];
    case "organizations":
      return [row.status === "Suspended" ? "Restore" : "Suspend"];
    case "verifications":
      return Object.hasOwn(transitions, row.status)
        ? transitions[row.status]
        : [];
    case "reports":
      if (row.status === "Open")
        return ["Start investigation", "Resolve", "Escalate"];
      if (row.status === "Investigating") return ["Resolve", "Escalate"];
      if (row.status === "Escalated" && session.role === "Super Admin")
        return ["Resolve"];
      return [];
    case "disputes":
      if (row.status === "Escalated" && session.role === "Super Admin")
        return ["Resolve"];
      return row.status === "Open" ? ["Resolve", "Escalate"] : [];
    case "incidents":
      return ["Resolved", "Escalated"].includes(row.status)
        ? []
        : ["Resolve", "Escalate"];
    case "settings":
      return ["Change value"];
    case "disasters":
      return ["Issue announcement"];
    default:
      return [];
  }
}

export function stale(snapshot, now = Date.now()) {
  return !(Date.parse(snapshot.validUntil) > now);
}
