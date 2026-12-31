import { units } from "./data";
import { dateLabel, partners } from "./operations";

export default function Missions({ data, plan, save, integration }) {
  const suggestions = partners(plan);
  const records = data.requests.map((r) =>
    typeof r === "string" ? { id: r, status: "Pending" } : r,
  );
  const cards = new Map(
    suggestions.map((s) => [s.id, { ...s, status: "Suggested" }]),
  );
  for (const r of records) cards.set(r.id, { ...cards.get(r.id), ...r });
  const official = (data.missions || []).map((m) => ({
    ...m,
    official: true,
    source: data.organizations.find((o) => o.id === m.supplierId)?.name,
    partner: data.organizations.find((o) => o.id === m.transportProviderId)
      ?.name,
    village: data.villages.find((v) => v.id === m.villageId)?.name,
    type: m.resourceType,
  }));
  for (const m of official) cards.set(m.id, m);
  function transition(mission, status) {
    const now = new Date().toISOString();
    const updated = {
      ...mission,
      status,
      createdAt: mission.createdAt || now,
      history: [...(mission.history || []), { status, time: now }],
    };
    save(
      "requests",
      [...records.filter((r) => r.id !== mission.id), updated],
      status + " · Local partnership for " + (mission.village || mission.id),
    );
  }
  return (
    <>
      <p className="note">
        {integration?.distribution.status === "ready"
          ? "Partnership suggestions come from the current distribution projection."
          : "Distribution projection unavailable."}{" "}
        No backend reservation or dispatch is performed. Requests and reviews
        stay in this browser.
      </p>
      {[...cards.values()].map((m) => (
        <section key={m.id}>
          <div className="sectionhead">
            <h2>{m.village || "Archived request"}</h2>
            <em>
              {m.official ? "Recorded" : "Local"} · {m.status}
            </em>
          </div>
          <p>
            Supplier · <b>{m.source || "Unavailable"}</b><br/>Transport provider ·{" "}
            {m.partner || "transport provider unavailable"}
          </p>
          <p>
            {m.quantity ?? "Unknown quantity"} {units[m.type]} · {m.type} ·{" "}
            {m.urgency || "Unknown"} urgency
          </p>
          {!!m.reservedTrips && <p>Proposed transport reservation · {m.reservedTrips} boat trip(s)</p>}
          <details open={m.status === "Pending"}>
            <summary>Review mission details and activity</summary>
            <p>Mission ID · {m.id}</p>
            <p>Requested · {dateLabel(m.createdAt)}</p>
            {!m.official && m.partner && (
              <p>
                Matching reason · {m.source} supplies compatible{" "}
                {m.type.toLowerCase()}; {m.partner} provides transport with{" "}
                {m.reservedTrips || 0} proposed trip
                {m.reservedTrips === 1 ? "" : "s"} for {m.village}.
              </p>
            )}
            {(m.history || []).map((h, i) => (
              <p key={i}>
                {dateLabel(h.time)} · {h.status}
              </p>
            ))}
            {!m.official && m.status === "Pending" && (
              <div className="filters">
                {["Accepted", "Rejected"].map((s) => (
                  <button key={s} onClick={() => transition(m, s)}>
                    {s === "Accepted" ? "Accept" : "Reject"} locally
                  </button>
                ))}
              </div>
            )}
          </details>
          {!m.official && m.status === "Suggested" && (
            <button onClick={() => transition(m, "Pending")}>
              Request partnership locally
            </button>
          )}
        </section>
      ))}
      {!cards.size && (
        <section>
          No complementary stock and transport matches in the current plan.
        </section>
      )}
      <a href="#reports" className="cta">View projected impact →</a>
    </>
  );
}
