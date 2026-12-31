import { MapPin, Route, Handshake, SlidersHorizontal } from "lucide-react";
import { categories, metrics, units } from "./data";
import { coverage, dateLabel, partners } from "./operations";

export default function Overview({ data, plan, source, integrationAssets }) {
  const count = (rows) => new Set(rows.map((r) => r.owner)).size;
  const transport = data.inventory
    .filter((r) => r.type === "Transport")
    .reduce((n, r) => n + r.qty, 0);
  return (
    <>
      <section className="area">
        <small>ACTIVE RESPONSE AREA</small>
        <h2>Sylhet &amp; Sunamganj</h2>
        <p>Bangladesh · Synthetic coordination pilot</p>
        <div className="source-line">
          {source} · {data.editedAt ? "Draft updated" : "Source updated"}{" "}
          {dateLabel(data.editedAt || data.updatedAt)}
        </div>
      </section>
      <div className="metrics">
        {[
          [
            "Villages requiring assistance",
            count(data.needs.filter((r) => r.qty > r.allocated)),
          ],
          [
            "Critical shortages · villages",
            count(
              data.needs.filter((r) => coverage(r) === "Critical shortage"),
            ),
          ],
          ["Participating organizations", data.organizations.length],
          ["Available transport trips", transport],
          ["Suggested partnerships", partners(plan).length],
        ].map(([label, value]) => (
          <article key={label}>
            <small>{label}</small>
            <strong>{value}</strong>
          </article>
        ))}
      </div>
      <section>
        <h2>Outstanding demand</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Resource",
                  "Current shortage",
                  "Projected shortage",
                  "Coverage under plan",
                ].map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {categories.map((type) => {
                const rows = data.needs.filter((r) => r.type === type),
                  before = metrics(rows),
                  after = metrics(
                    rows.map((r) => ({
                      ...r,
                      allocated: plan.recommendations[r.id],
                    })),
                  );
                return (
                  <tr key={type}>
                    <td>{type}</td>
                    <td>
                      {before.unmet} {units[type]}
                    </td>
                    <td>
                      {after.unmet} {units[type]}
                    </td>
                    <td>
                      {after.coverage === null
                        ? "No demand"
                        : before.coverage + "% → " + after.coverage + "%"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h2>Population indicators</h2>
        {integrationAssets.population.status === "loading" && (
          <p role="status">Loading modeled population estimates…</p>
        )}
        {integrationAssets.population.status === "unavailable" && (
          <p role="alert">
            Population estimates unavailable:{" "}
            {integrationAssets.population.reason}
          </p>
        )}
        {integrationAssets.population.status === "ready" && (
          <>
            <p>
              WorldPop modeled {integrationAssets.population.data.metadata.sourceYear} estimates.
              They are not confirmed disaster impact or relief demand.
            </p>
            <div className="metrics">
              {integrationAssets.population.data.estimates.map((area) => (
                <article key={area.administrativeArea}>
                  <small>{area.administrativeArea} · {area.adminLevel}</small>
                  <strong>{area.populationEstimate.toLocaleString()}</strong>
                  <span>{area.unit} · estimate</span>
                </article>
              ))}
            </div>
            <small>
              {integrationAssets.population.data.metadata.attribution} ·{" "}
              {integrationAssets.population.data.metadata.license}
            </small>
          </>
        )}
      </section>
      <div className="cards">
        {[
          [MapPin, "Open Disaster Map", "disaster-map"],
          [Route, "Run Optimization", "optimization/run"],
          [Handshake, "Review Partnerships", "partnerships"],
          [SlidersHorizontal, "Start Simulation", "simulation"],
        ].map(([Icon, label, hash]) => (
          <a className="tile action" key={hash} href={"#" + hash}>
            <Icon size={20} />
            {label}
          </a>
        ))}
      </div>
    </>
  );
}

export function ImpactTable({data, plan}) {
  return <div className="scroll"><table className="impact-table" aria-label="Current and projected demand fulfillment">
    <thead><tr>{["Resource","Available inventory","Current shortage","Projected shortage","Demand covered"].map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
    <tbody>{categories.map(type=>{
      const rows=data.needs.filter(r=>r.type===type);
      const before=metrics(rows);
      const after=metrics(rows.map(r=>({...r,allocated:plan.recommendations[r.id]})));
      const inventory=data.inventory.filter(r=>r.type===type).reduce((n,r)=>n+r.qty,0);
      return <tr key={type}><th scope="row">{type}</th><td>{inventory} {units[type]}</td><td>{before.unmet} {units[type]}</td><td>{after.unmet} {units[type]}</td><td>
        {before.coverage===null ? "No recorded demand" : <><b>{before.coverage}% → {after.coverage}%</b><progress aria-label={type+" projected demand coverage"} value={after.coverage} max="100"/></>}
      </td></tr>;
    })}</tbody></table></div>;
}
