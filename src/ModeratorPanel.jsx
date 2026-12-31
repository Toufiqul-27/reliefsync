import { dateLabel, partners } from "./operations";
import { units } from "./data";

const decisions = ["Approved", "Rejected", "Revision requested"];

function normalizedRequests(requests = []) {
  return requests.map((request) =>
    typeof request === "string"
      ? { id: request, status: "Pending" }
      : request,
  );
}

function ReviewActions({ onReview }) {
  return (
    <div className="filters">
      {decisions.map((status) => (
        <button
          className="quiet"
          key={status}
          onClick={() => onReview(status)}
        >
          {status} · demo
        </button>
      ))}
    </div>
  );
}

function ReviewHistory({ entries }) {
  if (!entries?.length) return <p>No review actions recorded.</p>;
  return entries.map((entry, index) => (
    <p key={index}>
      {dateLabel(entry.time)} · {entry.status}
    </p>
  ));
}

export default function ModeratorPanel({ data, plan, save }) {
  const requests = normalizedRequests(data.requests);
  const suggestions = new Map(partners(plan).map((item) => [item.id, item]));
  const reviews = data.reviews || [];
  const missionRecords = data.missions || [];

  function getReview(kind, itemId) {
    return reviews.find(
      (item) => item.kind === kind && item.itemId === String(itemId),
    );
  }

  function recordReview(kind, itemId, status, collection) {
    const now = new Date().toISOString();
    const current =
      kind === "partnership"
        ? requests.find((item) => item.id === itemId)
        : getReview(kind, itemId);
    const updated = {
      ...(current || {}),
      id: itemId,
      kind,
      itemId: String(itemId),
      status,
      history: [...(current?.history || []), { status, time: now }],
    };

    if (kind === "partnership") {
      save(
        "requests",
        requests.map((item) => (item.id === itemId ? updated : item)),
        status + " · Demo partnership review for " + (current?.village || itemId),
      );
      return;
    }

    const next = [
      ...reviews.filter(
        (item) => !(item.kind === kind && item.itemId === String(itemId)),
      ),
      updated,
    ];
    save(
      "reviews",
      next,
      status + " · Demo " + collection + " review",
    );
  }

  function requestHistory(request) {
    return (
      <details>
        <summary>Request status and history</summary>
        <p>Current request status · {request.status || "Pending"}</p>
        <ReviewHistory entries={request.history} />
      </details>
    );
  }

  return (
    <>
      <p className="note" role="note">
        Demonstration-only Moderator workspace. Approve, reject and revision
        actions are saved only in this browser draft. No production
        authentication, authorization, allocation, reservation or dispatch is
        performed.
      </p>

      <section>
        <h2>Partnership requests</h2>
        <p>
          Only locally submitted requests appear here. Calculated suggestions
          are not treated as requests until someone submits one from
          Partnerships.
        </p>
        {requests.map((request) => {
          const item = { ...suggestions.get(request.id), ...request };
          return (
            <article key={request.id}>
              <div className="sectionhead">
                <h3>{item.village || "Partnership request"}</h3>
                <em>{item.status || "Pending"}</em>
              </div>
              <p>
                {item.source || "Supplier unavailable"} ·{" "}
                {item.partner || "Transport provider unavailable"} ·{" "}
                {item.quantity ?? "Unknown quantity"}{" "}
                {units[item.type] || ""}
                {item.type ? " " + item.type : ""}
              </p>
              {requestHistory(item)}
              <ReviewActions
                onReview={(status) =>
                  recordReview("partnership", request.id, status)
                }
              />
            </article>
          );
        })}
        {!requests.length && (
          <p>No partnership requests to review in this workspace.</p>
        )}
      </section>

      <section>
        <h2>Resource allocation recommendations</h2>
        <p>
          Recommendations are calculated from current needs, inventory,
          transport availability and the existing distribution planner.
        </p>
        {plan.shipments.map((shipment) => {
          const review = getReview("allocation", shipment.id);
          return (
            <article key={"allocation:" + shipment.id}>
              <div className="sectionhead">
                <h3>{shipment.village} · {shipment.type}</h3>
                <em>
                  {review?.status || "Awaiting review"}
                </em>
              </div>
              <p>
                {shipment.quantity} {units[shipment.type]} from{" "}
                {shipment.source} · {shipment.urgency} priority ·{" "}
                {shipment.partner
                  ? shipment.partner +
                    " transport · " +
                    shipment.reservedTrips +
                    " proposed trip"
                  : shipment.access + " · direct"}
              </p>
              <details>
                <summary>Recommendation basis</summary>
                <p>
                  Compatible recorded stock and the planner&apos;s
                  priority-first distribution result. This is a recommendation,
                  not an allocation or dispatch.
                </p>
                <ReviewHistory entries={review?.history} />
              </details>
              <ReviewActions
                onReview={(status) =>
                  recordReview("allocation", shipment.id, status, "allocation")
                }
              />
            </article>
          );
        })}
        {!plan.shipments.length && (
          <p>No distribution recommendations are available.</p>
        )}
      </section>

      <section>
        <h2>Proposed relief missions</h2>
        <p>
          Mission proposals below are derived from the current calculated
          shipments. Recorded mission rows, if supplied by a future backend,
          remain separate from these projections.
        </p>
        {plan.shipments.map((shipment) => {
          const review = getReview("mission", shipment.id);
          return (
            <article key={"mission:" + shipment.id}>
              <div className="sectionhead">
                <h3>{shipment.village} · {shipment.type}</h3>
                <em>{review?.status || "Projected · not dispatched"}</em>
              </div>
              <p>
                Supplier · {shipment.source} · Transport ·{" "}
                {shipment.partner || "Direct road access"} ·{" "}
                {shipment.quantity} {units[shipment.type]}
              </p>
              <details>
                <summary>Mission proposal history</summary>
                <ReviewHistory entries={review?.history} />
              </details>
              <ReviewActions
                onReview={(status) =>
                  recordReview("mission", shipment.id, status, "mission")
                }
              />
            </article>
          );
        })}
        {missionRecords.map((mission) => (
          <article key={"recorded:" + mission.id}>
            <div className="sectionhead">
              <h3>Recorded mission · {mission.id}</h3>
              <em>{mission.status || "Status unavailable"}</em>
            </div>
            <p>
              Backend-recorded mission. Moderator decisions in this panel remain
              local and do not update this record.
            </p>
            <ReviewHistory entries={mission.history} />
          </article>
        ))}
        {!plan.shipments.length && !missionRecords.length && (
          <p>No proposed or recorded missions are available.</p>
        )}
      </section>
    </>
  );
}
