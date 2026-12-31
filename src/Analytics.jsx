import { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  CartesianGrid,
} from "recharts";
import { ArrowRight, Printer } from "lucide-react";
import { categories, metrics, units } from "./data";

import { ImpactTable } from "./Overview";
import CommunityIntelligence from "./CommunityIntelligence";
export function Summary({ data, category, choose }) {
  const rows = data.needs.filter((r) => r.type === category),
    m = metrics(rows),
    unit = units[category];
  const available = data.inventory
    .filter((r) => r.type === category)
    .reduce((s, r) => s + r.qty, 0);
  return (
    <>
      <div className="sectionhead">
        <h2>Resource overview</h2>
        <select
          aria-label="Overview resource"
          value={category}
          onChange={(e) => choose(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>
      <div className="metrics">
        {[
          ["Available", available],
          ["Total demand", m.demand],
          ["Unmet demand", m.unmet],
          ["Excess allocation", m.excess],
        ].map(([label, n]) => (
          <article key={label}>
            <small>{label}</small>
            <strong>{n.toLocaleString()}</strong>
            <span>{unit}</span>
          </article>
        ))}
      </div>
      <p className="note">
        Demand coverage{" "}
        <b>{m.coverage === null ? "No demand" : m.coverage + "%"}</b> ·{" "}
        {data.organizations.length} participating organizations
      </p>
    </>
  );
}

function Comparison({ rows, type, recommended }) {
  const before = metrics(rows);
  const after = metrics(
    rows.map((r) => ({ ...r, allocated: recommended[r.id] })),
  );
  const chart = [
    ["Fulfilled", before.fulfilled, after.fulfilled],
    ["Unmet", before.unmet, after.unmet],
    ["Excess", before.excess, after.excess],
  ].map(([name, Existing, Recommended]) => ({ name, Existing, Recommended }));
  return (
    <>
      <p>
        <b>
          {after.fulfilled - before.fulfilled} additional {units[type]}{" "}
          projected to be covered
        </b>{" "}
        · {after.unmet} still needed · coverage{" "}
        {before.coverage === null ? "—" : before.coverage + "%"} →{" "}
        {after.coverage === null ? "—" : after.coverage + "%"}
      </p>
      <ResponsiveContainer width="100%" height={230}>
        <BarChart data={chart}>
          <CartesianGrid vertical={false} stroke="#e1e8e4" />
          <XAxis dataKey="name" />
          <YAxis allowDecimals={false} />
          <Tooltip />
          <Legend />
          <Bar dataKey="Existing" fill="#a9c9bd" />
          <Bar dataKey="Recommended" fill="#17765c" />
        </BarChart>
      </ResponsiveContainer>
    </>
  );
}

function PlanDetails({ rows, plan, category, integration }) {
  const shipments = plan.shipments.filter((s) => s.type === category);
  const released = plan.released.filter((s) => s.type === category);
  const unresolved = plan.unresolved.filter((s) => s.type === category);
  const remaining = plan.remainingStock
    .filter((r) => r.type === category)
    .reduce((sum, r) => sum + r.quantity, 0);
  const trips = plan.shipments.filter((s) => s.reservedTrips > 0);
  return (
    <>
      {released.map((r) => (
        <p key={r.needId + r.source}>
          <b>Reclaim excess:</b> {r.quantity} {units[category]} from {r.village}{" "}
          into {r.source}&apos;s available stock (planned, not dispatched).
        </p>
      ))}
      <h3>Recommended distribution</h3>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              {[
                "Village",
                "Urgency",
                "Current",
                "Recommended",
                "Still needed",
              ].map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.owner}</td>
                <td>{r.urgency}</td>
                <td>{r.allocated}</td>
                <td>{plan.recommendations[r.id]}</td>
                <td>{Math.max(0, r.qty - plan.recommendations[r.id])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        <b>
          {remaining} {units[category]}
        </b>{" "}
        remain available under this plan.
      </p>
      {category === "Transport" && trips.length > 0 && (
        <>
          <h3>Proposed boat trip reservations</h3>
          {trips.map((s) => (
            <p key={s.id}>
              {s.partner} → {s.village} · {s.quantity} {units[s.type]}{" "}
              {s.type.toLowerCase()} · {s.reservedTrips}{" "}
              {s.reservedTrips === 1 ? "trip" : "trips"}
            </p>
          ))}
        </>
      )}
      {integration?.allocation.status === "ready" && (
        <details>
          <summary>Resource-only allocation stock check</summary>
          <p>
            {integration.allocation.data.explanation} This check does not
            reserve transport; the distribution plan below handles access and
            trip reservations.
          </p>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Organization</th>
                  <th>Remaining {category.toLowerCase()}</th>
                </tr>
              </thead>
              <tbody>
                {integration.allocation.data.remainingStock
                  .filter((stock) => stock.key.endsWith("|" + category))
                  .map((stock) => (
                    <tr key={stock.key}>
                      <td>{stock.key.slice(0, stock.key.lastIndexOf("|"))}</td>
                      <td>
                        {stock.quantity} {units[category]}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      <h3>Proposed shipments</h3>
      {shipments.length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Supplier",
                  "Village",
                  "Quantity",
                  "Access / transport",
                  "Recommendation basis",
                ].map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shipments.map((s) => (
                <tr key={s.id}>
                  <td>{s.source}</td>
                  <td>{s.village}<br/><small>{s.urgency} priority · {s.access}</small></td>
                  <td>
                    {s.quantity} {units[s.type]}
                  </td>
                  <td>
                    {s.partner
                      ? s.partner +
                        " · " +
                        s.reservedTrips +
                        (s.reservedTrips === 1
                          ? " proposed trip"
                          : " proposed trips")
                      : s.access + " · direct"}
                  </td>
                  <td>
                    {s.urgency} priority · {s.source} compatible stock
                    {s.partner
                      ? " · " + s.partner + " transport reservation"
                      : " · road-access delivery"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>No additional compatible shipments for this resource.</p>
      )}
      {unresolved.map((r) => (
        <p key={r.needId}>
          <b>{r.village}:</b> {r.quantity} {units[category]} unmet — {r.reason}.
        </p>
      ))}
      <p className="note">
        Greedy priority-first plan. Only recorded, traceable planned excess can
        be reclaimed. Delivered or unknown allocations remain unchanged.
        Proposed boat trips are reserved once per shipment; cargo capacity, road
        safety, weather and real travel routes must be verified before dispatch.
      </p>
    </>
  );
}

export function Analytics({
  page,
  data,
  category,
  choose,
  plan,
  integration,
}) {
  const [shown, show] = useState(location.hash === "#optimization/run");
  const rows = data.needs.filter((r) => r.type === category);
  const opt = page === "Optimization",
    report = page === "Reports";
  return (
    <>
      {report && <section><h2>Projected fulfillment by resource</h2><ImpactTable {...{data,plan}}/><p className="note">Projection from the full synthetic plan. Local partnership decisions do not confirm dispatch or delivery.</p></section>}
      <Summary {...{ data, category, choose }} />
      {opt && (
        <section>
          <h2>Distribution plan</h2>
          <p>
            Calculate a priority-first plan from current needs, stock, available
            transport trips and traceable excess. Changes to any record are
            reflected in the next recommendation.
          </p>
          {shown ? <a className="cta" href="#partnerships">Review NGO partnerships <ArrowRight size={16}/></a> : <button onClick={() => show(true)}>
            Optimize Distribution <ArrowRight size={16} />
          </button>}
        </section>
      )}
      <section>
        <div className="sectionhead">
          <h2>{opt ? "Existing distribution" : "Coverage by village"}</h2>
          <span>{units[category]}</span>
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {["Village", "Demand", "Allocated", "Shortage", "Excess"].map(
                  (k) => (
                    <th key={k}>{k}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.owner}</td>
                  <td>{r.qty}</td>
                  <td>{r.allocated}</td>
                  <td>{Math.max(0, r.qty - r.allocated)}</td>
                  <td>{Math.max(0, r.allocated - r.qty)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <p>No village demand recorded for this resource.</p>}
      </section>
      <section>
        <h2>
          Existing and proposed coverage <em>Projection</em>
        </h2>
        {opt && !shown ? (
          <p>Select Optimize Distribution to calculate the proposed plan.</p>
        ) : (
          <>
            {opt && (
              <details open>
                <summary>Why this recommendation?</summary>
                <PlanDetails {...{ rows, plan, category, integration }} />
              </details>
            )}
            <Comparison
              rows={rows}
              type={category}
              recommended={plan.recommendations}
            />
          </>
        )}
      </section>
      {!opt && !report && <CommunityIntelligence data={data} />}
      {report ? (
        <section>
          <div className="sectionhead">
            <h2>Organization contributions</h2>
            <button onClick={() => window.print()}>
              <Printer size={15} /> Print
            </button>
          </div>
          <p>
            Available inventory by organization. Existing distribution
            efficiency is{" "}
            {rows.some((r) => r.allocated)
              ? Math.round(
                  (100 * metrics(rows).fulfilled) /
                    rows.reduce((s, r) => s + r.allocated, 0),
                ) + "%"
              : "unavailable"}{" "}
            for {category.toLowerCase()} (fulfilled / allocated). Allocated
            share of recorded stock is{" "}
            {(() => {
              const allocated = rows.reduce((s, r) => s + r.allocated, 0);
              const available = data.inventory
                .filter((r) => r.type === category)
                .reduce((s, r) => s + r.qty, 0);
              return allocated + available
                ? Math.round((100 * allocated) / (allocated + available)) + "%"
                : "unavailable";
            })()}{" "}
            (allocated / allocated plus available). Delivered utilization
            requires dispatch records.
          </p>
          {data.organizations.map((o) => (
            <p key={o.name}>
              {o.name} ·{" "}
              {data.inventory
                .filter((r) => r.owner === o.name && r.type === category)
                .reduce((s, r) => s + r.qty, 0)}{" "}
              {units[category]} available
            </p>
          ))}
        </section>
      ) : (
        !opt && (
          <section>
            <h2>Recent collaboration activity</h2>
            {data.activity.length ? (
              data.activity.slice(0, 5).map((a, i) => <p key={i}>{a}</p>)
            ) : (
              <p>
                No activity recorded yet. Add a resource or request a
                partnership to start the local log.
              </p>
            )}
          </section>
        )
      )}
    </>
  );
}
