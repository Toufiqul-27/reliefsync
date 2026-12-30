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
import {
  categories,
  metrics,
  units,
  organizations,
  fixture,
  compatible,
  initial,
} from "./data";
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
        {organizations.length} participating organizations
      </p>
    </>
  );
}
function Comparison({ rows, type }) {
  const m = metrics(rows),
    after = metrics(rows.map((r) => ({ ...r, allocated: fixture[r.id] })));
  const chart = [
    ["Fulfilled", m.fulfilled, after.fulfilled],
    ["Unmet", m.unmet, after.unmet],
    ["Excess", m.excess, after.excess],
  ].map(([name, Existing, Recommended]) => ({ name, Existing, Recommended }));
  return (
    <>
      <p>
        {after.fulfilled - m.fulfilled} additional {units[type]} fulfilled ·{" "}
        {after.unmet} {units[type]} still needed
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
export function Analytics({ page, data, category, choose }) {
  const [shown, show] = useState(false);
  const rows = data.needs.filter((r) => r.type === category);
  const valid =
    compatible(data.needs) &&
    JSON.stringify(data.inventory) === JSON.stringify(initial.inventory);
  const opt = page === "Optimization",
    report = page === "Reports";
  return (
    <>
      <Summary {...{ data, category, choose }} />
      {opt && (
        <section>
          <h2>Distribution plan</h2>
          <p>
            Preview a fixed synthetic recommendation. Live optimization requires
            the team leader’s allocation service.
          </p>
          <button disabled={!valid} onClick={() => show(true)}>
            Optimize Distribution <ArrowRight size={16} />
          </button>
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
          Before and after <em>Demo fixture</em>
        </h2>
        {!valid ? (
          <p>
            Records have changed. A recommendation for this dataset requires the
            live service.
          </p>
        ) : opt && !shown ? (
          <p>Select Optimize Distribution to inspect the example plan.</p>
        ) : (
          <>
            {opt && (
              <>
                <p>
                  The example redirects 30 excess food kits from Lakshmipur to
                  Joypur. Current water and medicine allocations stay at their
                  recorded levels.
                </p>
                <h3>Recommended distribution</h3>
                <table>
                  <thead>
                    <tr>
                      <th>Village</th>
                      <th>Recommended {units[category]}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td>{r.owner}</td>
                        <td>{fixture[r.id]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
            <Comparison rows={rows} type={category} />
          </>
        )}
      </section>
      {report ? (
        <section>
          <div className="sectionhead">
            <h2>Organization contributions</h2>
            <button onClick={() => window.print()}>
              <Printer size={15} />
              Print
            </button>
          </div>
          <p>
            Available inventory by organization. Distribution efficiency is{" "}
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
          {organizations.map((o) => (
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
                partnership to start the log.
              </p>
            )}
          </section>
        )
      )}
    </>
  );
}
