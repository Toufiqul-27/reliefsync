import { useMemo, useState } from "react";
import { categories, units, metrics } from "./data";
import { createWorkspaceSnapshot } from "./services/integrationService";

const actions = [
  "Increase village demand",
  "Report a road blockage",
  "Restore road access",
  "Disable an organization",
  "Reduce inventory",
  "Add a donation",
  "Reduce boat availability",
  "Introduce a new emergency need",
];
const presets = [
  "Flash flood",
  "Bridge disruption",
  "Transport shortage",
  "Sudden demand increase",
  "Supply shortage",
  "Multi-organization response",
];
function Select({ label, value, values, onChange }) {
  return (
    <label>
      {label}
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}

export default function Simulation({ data, integrationAssets }) {
  const [base, setBase] = useState(null),
    [scenario, setScenario] = useState(null);
  const current = scenario || data;
  const integration = useMemo(
    () => createWorkspaceSnapshot(current, integrationAssets),
    [current, integrationAssets],
  );
  const plan = integration.distribution.data;
  const [action, choose] = useState(actions[0]),
    [village, place] = useState(data.villages[0]?.name || ""),
    [owner, agency] = useState(data.organizations[0]?.name || "");
  const [type, resource] = useState("Food"),
    [amount, quantity] = useState("10"),
    [busy, wait] = useState(false),
    [message, notify] = useState("");
  const villageAction = [
    actions[0],
    actions[1],
    actions[2],
    actions[7],
  ].includes(action);
  const numeric = [actions[0], ...actions.slice(4)].includes(action);
  function start() {
    const copy = structuredClone(data);
    setBase(copy);
    setScenario(copy);
    notify("");
  }
  function apply(preset) {
    const next = structuredClone(scenario);
    const v = next.villages.find((x) => x.name === village);
    const o = next.organizations.find((x) => x.name === owner);
    const n = Number(amount);
    function stock(org, kind, delta) {
      let row = next.inventory.find((r) => r.owner === org && r.type === kind);
      if (!row && delta < 0) throw Error("No matching inventory to reduce.");
      if (!row) {
        row = { id: crypto.randomUUID(), owner: org, type: kind, qty: 0 };
        next.inventory.push(row);
      }
      if (delta < 0 && row.qty === 0)
        throw Error("Available stock is already zero.");
      row.qty = Math.max(0, row.qty + delta);
      if (!Number.isSafeInteger(row.qty))
        throw Error("Quantity exceeds the supported range.");
    }
    function demand(target, kind, delta, emergency = false) {
      let row = next.needs.find(
        (r) => r.owner === target.name && r.type === kind,
      );
      if (emergency && row)
        throw Error("This need exists. Use Increase village demand.");
      if (!row) {
        row = {
          id: crypto.randomUUID(),
          owner: target.name,
          type: kind,
          qty: 0,
          allocated: 0,
          sources: [],
          access: target.roadStatus === "blocked" ? "Boat required" : "Road",
          urgency: "Critical",
        };
        next.needs.push(row);
      }
      row.qty += delta;
      if (!Number.isSafeInteger(row.qty))
        throw Error("Demand exceeds the supported range.");
    }
    function road(target, blocked) {
      target.roadStatus = blocked ? "blocked" : "open";
      next.needs
        .filter((r) => r.owner === target.name)
        .forEach((r) => {
          r.access = blocked ? "Boat required" : "Road";
        });
    }
    try {
      if (preset) {
        const first = next.needs[0],
          target = next.villages.find((x) => x.name === first?.owner);
        const supply = next.inventory.find(
          (r) =>
            r.qty > 0 &&
            r.type !== "Transport" &&
            next.organizations.some((o) => o.name === r.owner),
        );
        const boat = next.organizations.find(
          (o) =>
            /boat|both/i.test(o.transportType) &&
            next.inventory.some(
              (r) => r.owner === o.name && r.type === "Transport" && r.qty > 0,
            ),
        );
        if (!target)
          throw Error("This preset needs a village with recorded demand.");
        if ([presets[0], presets[1], presets[5]].includes(preset))
          road(target, true);
        if ([presets[0], presets[3]].includes(preset))
          demand(target, first.type, Math.max(1, Math.ceil(first.qty / 2)));
        if (preset === presets[2]) {
          if (!boat) throw Error("No available boat trips.");
          stock(boat.name, "Transport", -1);
        }
        if (preset === presets[4] || preset === presets[5]) {
          if (!supply) throw Error("No active supplier stock.");
          stock(
            supply.owner,
            supply.type,
            preset === presets[4] ? -Math.ceil(supply.qty / 2) : 10,
          );
          if (preset === presets[5]) demand(target, supply.type, 10);
        }
      } else {
        if (numeric && (!Number.isSafeInteger(n) || n <= 0))
          throw Error("Enter a positive whole quantity.");
        if (villageAction && !v) throw Error("Select an available village.");
        if (!villageAction && !o) throw Error("Select an active organization.");
        if (action === actions[0] || action === actions[7])
          demand(v, type, n, action === actions[7]);
        if (action === actions[1] || action === actions[2])
          road(v, action === actions[1]);
        if (action === actions[3]) {
          next.organizations = next.organizations.filter((x) => x !== o);
          next.inventory = next.inventory.filter((r) => r.owner !== o.name);
        }
        if (action === actions[4] || action === actions[5])
          stock(o.name, type, action === actions[4] ? -n : n);
        if (action === actions[6]) {
          if (!/boat|both/i.test(o.transportType))
            throw Error("Select a boat operator.");
          stock(o.name, "Transport", -n);
        }
      }
      // Apply an immutable copy synchronously. A deferred update could race
      // with Reset/Exit and overwrite the baseline with an old scenario.
      setScenario(next);
      wait(false);
      notify((preset || action) + " applied to this scenario.");
    } catch (error) {
      notify(error.message);
    }
  }
  return (
    <>
      <div className="filters">
        <button
          disabled={busy || !scenario}
          onClick={() => {
            setScenario(null);
            setBase(null);
            notify("");
          }}
        >
          Exit simulation
        </button>
        <button disabled={busy || !!scenario} onClick={start}>
          Simulation Mode
        </button>
      </div>
      <section>
        <h2>{scenario ? "Simulation Mode" : "Baseline projection"}</h2>
        <p>
          {scenario
            ? "Scenario changes apply only to this isolated session."
            : "Baseline from the synthetic workspace. Field observations are unavailable."}
        </p>
        {scenario && (
          <fieldset disabled={busy}>
            <div className="fields">
              <Select
                label="Scenario action"
                value={action}
                onChange={choose}
                values={actions}
              />
              {villageAction ? (
                <Select
                  label="Village"
                  value={village}
                  onChange={place}
                  values={current.villages.map((v) => v.name)}
                />
              ) : (
                <Select
                  label="Organization"
                  value={owner}
                  onChange={agency}
                  values={["", ...current.organizations.map((o) => o.name)]}
                />
              )}
              {numeric && action !== actions[6] && (
                <Select
                  label="Resource"
                  value={type}
                  onChange={resource}
                  values={categories}
                />
              )}
              {numeric && (
                <label>
                  Quantity
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={amount}
                    onChange={(e) => quantity(e.target.value)}
                  />
                </label>
              )}
            </div>
            <button onClick={() => apply()}>Apply change</button>
            <h3>Scenario presets</h3>
            <div className="filters">
              {presets.map((p) => (
                <button className="quiet" key={p} onClick={() => apply(p)}>
                  {p}
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                const reset = structuredClone(base);
                setScenario(reset);
                place(reset.villages[0]?.name || "");
                agency(reset.organizations[0]?.name || "");
                quantity("10");
                notify("Scenario reset to baseline.");
              }}
            >
              Reset scenario
            </button>
          </fieldset>
        )}
        <p role="status">
          {busy ? "Calculating proposed distribution…" : message}
        </p>
      </section>
      <section>
        <h2>{scenario ? "Simulated impact" : "Baseline projection"}</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Resource",
                  "Baseline demand",
                  "Current demand",
                  "Baseline stock", "Current stock", "Projected shortage",
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {categories.map((t) => {
                const rows = current.needs.filter((r) => r.type === t);
                return (
                  <tr key={t}>
                    <td>
                      {t} · {units[t]}
                    </td>
                    <td>
                      {
                        metrics(
                          (base || data).needs.filter((r) => r.type === t),
                        ).demand
                      }
                    </td>
                    <td>{metrics(rows).demand}</td>
<td>{(base || data).inventory.filter(r => r.type === t).reduce((a,r) => a + Number(r.qty), 0)}</td>
<td>{current.inventory.filter(r => r.type === t).reduce((a,r) => a + Number(r.qty), 0)}</td>
                    <td>
                      {
                        metrics(
                          rows.map((r) => ({
                            ...r,
                            allocated: plan.recommendations[r.id] ?? 0,
                          })),
                        ).unmet
                      }
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h2>Routing impact</h2>
        <p className="note">
          Road-access changes in this simulator affect distribution constraints
          only. They are not verified closures and are not mapped to OSM way
          IDs; routing changes require an explicit route scenario with
          `blockedSegments`.
        </p>
        {integration.routing.status === "ready" ? (
          <>
            <p>
              The supplied route request and scenarios are planning estimates,
              not verified navigation.
            </p>
            <p>
              Primary route · {integration.routing.data.primary.status}
              {integration.routing.data.primary.status === "ok" &&
                " · " +
                  integration.routing.data.primary.totalDistanceKm.toFixed(2) +
                  " km"}
            </p>
            {integration.routing.data.scenarios.map(({ scenario: routeScenario, route }) => (
              <p key={routeScenario.name || JSON.stringify(routeScenario)}>
                {routeScenario.name || "Scenario"} · {route.status}
                {route.status === "ok" &&
                  " · " + route.totalDistanceKm.toFixed(2) + " km"}
              </p>
            ))}
          </>
        ) : (
          <p>
            {integration.routing.reason}. This simulator changes local access
            constraints only; simulated closures are not verified events and no
            route geometry is generated without a route request.
          </p>
        )}
      </section>
    </>
  );
}
