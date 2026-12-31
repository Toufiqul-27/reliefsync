import { categories, metrics, units } from "./data";
import { partners } from "./operations";
import { deploymentDataset } from "./data/deploymentDataset.js";

const assetLabels = {
  roads: "OSM road pilot",
  boundaries: "Administrative boundaries",
  population: "Population estimates",
};

function requestRows(requests = []) {
  return requests.map((request) =>
    typeof request === "string"
      ? { id: request, status: "Pending" }
      : request,
  );
}

function assetCount(asset) {
  if (asset.status !== "ready") return null;
  if (asset.data.ways) return asset.data.ways.length + " ways";
  if (asset.data.features) return asset.data.features.length + " features";
  if (asset.data.estimates) return asset.data.estimates.length + " estimates";
  return "Available";
}

export default function AdminPanel({
  data,
  plan,
  integration,
  integrationAssets,
  source,
  backendState,
}) {
  const requests = requestRows(data.requests);
  const suggestions = partners(plan);
  const recordedMissions = data.missions || [];
  const needsByVillage = data.needs;
  const shortVillages = new Set(
    needsByVillage
      .filter((need) => need.qty > need.allocated)
      .map((need) => need.owner),
  ).size;

  return (
    <>
      <p className="note" role="note">
        Demonstration-only Admin view. This panel reads the active workspace;
        it does not authenticate users, enforce permissions, or change backend
        records.
      </p>

      <div className="metrics">
        {[
          ["Organizations", data.organizations.length],
          ["Inventory records", data.inventory.length],
          ["Villages with unmet demand", shortVillages],
          ["Calculated partnership suggestions", suggestions.length],
          ["Recorded missions", recordedMissions.length],
        ].map(([label, value]) => (
          <article key={label}>
            <small>{label}</small>
            <strong>{value}</strong>
          </article>
        ))}
      </div>

      <section>
        <h2>Organization overview</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Organization</th>
                <th>Location</th>
                <th>Transport</th>
                <th>Inventory records</th>
                <th>Resource categories</th>
              </tr>
            </thead>
            <tbody>
              {data.organizations.map((organization) => {
                const inventory = data.inventory.filter(
                  (item) => item.owner === organization.name,
                );
                return (
                  <tr key={organization.id || organization.name}>
                    <td>{organization.name}</td>
                    <td>{organization.place || "Unavailable"}</td>
                    <td>{organization.transportType || "Unreported"}</td>
                    <td>{inventory.length}</td>
                    <td>{new Set(inventory.map((item) => item.type)).size}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!data.organizations.length && <p>No organizations in this workspace.</p>}
      </section>

      <section>
        <h2>Resource inventory overview</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th>Available quantity</th>
                <th>Inventory records</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => {
                const inventory = data.inventory.filter(
                  (item) => item.type === category,
                );
                return (
                  <tr key={category}>
                    <td>{category}</td>
                    <td>
                      {inventory.reduce((total, item) => total + item.qty, 0)}{" "}
                      {units[category]}
                    </td>
                    <td>{inventory.length}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>Village demand, allocation and shortage</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Village</th>
                <th>Resource</th>
                <th>Demand</th>
                <th>Allocated</th>
                <th>Shortage</th>
                <th>Excess</th>
                <th>Urgency</th>
              </tr>
            </thead>
            <tbody>
              {needsByVillage.map((need) => (
                <tr key={need.id}>
                  <td>{need.owner}</td>
                  <td>{need.type}</td>
                  <td>
                    {need.qty} {units[need.type]}
                  </td>
                  <td>
                    {need.allocated} {units[need.type]}
                  </td>
                  <td>
                    {Math.max(0, need.qty - need.allocated)} {units[need.type]}
                  </td>
                  <td>
                    {Math.max(0, need.allocated - need.qty)} {units[need.type]}
                  </td>
                  <td>{need.urgency || "Unreported"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!needsByVillage.length && <p>No village demand in this workspace.</p>}
      </section>

      <section>
        <h2>Resource category coverage</h2>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Resource</th>
                <th>Demand</th>
                <th>Fulfilled</th>
                <th>Remaining shortage</th>
                <th>Coverage</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => {
                const summary = metrics(
                  data.needs.filter((need) => need.type === category),
                );
                return (
                  <tr key={category}>
                    <td>{category}</td>
                    <td>
                      {summary.demand} {units[category]}
                    </td>
                    <td>
                      {summary.fulfilled} {units[category]}
                    </td>
                    <td>
                      {summary.unmet} {units[category]}
                    </td>
                    <td>
                      {summary.coverage === null
                        ? "No recorded demand"
                        : summary.coverage + "%"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>Partnership and mission status</h2>
        <p>
          {suggestions.length} calculated partnership suggestions ·{" "}
          {requests.length} locally recorded requests ·{" "}
          {recordedMissions.length} recorded missions.
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Record</th>
                <th>Organization / supplier</th>
                <th>Village</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={"request:" + request.id}>
                  <td>Partnership request · {request.id}</td>
                  <td>{request.source || "Unavailable"}</td>
                  <td>{request.village || "Unavailable"}</td>
                  <td>{request.status || "Pending"}</td>
                </tr>
              ))}
              {recordedMissions.map((mission) => (
                <tr key={"mission:" + mission.id}>
                  <td>Recorded mission · {mission.id}</td>
                  <td>
                    {data.organizations.find(
                      (organization) => organization.id === mission.supplierId,
                    )?.name || "Unavailable"}
                  </td>
                  <td>
                    {data.villages.find(
                      (village) => village.id === mission.villageId,
                    )?.name || "Unavailable"}
                  </td>
                  <td>{mission.status || "Unreported"}</td>
                </tr>
              ))}
              {suggestions.map((suggestion) => (
                <tr key={"suggestion:" + suggestion.id}>
                  <td>Calculated suggestion</td>
                  <td>
                    {suggestion.source} · transport by{" "}
                    {suggestion.partner}
                  </td>
                  <td>{suggestion.village}</td>
                  <td>Suggested · not submitted</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!requests.length && !recordedMissions.length && !suggestions.length && (
          <p>No partnership requests or mission records are available.</p>
        )}
      </section>

      <section>
        <h2>Data sources and availability</h2>
        <p>
          Active workspace source: <b>{source}</b>. Supabase demo status:{" "}
          <b>{backendState}</b>.
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Dataset</th>
                <th>Availability</th>
                <th>Loaded records</th>
                <th>Configured path / status</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(integrationAssets).map(([key, asset]) => (
                <tr key={key}>
                  <td>{assetLabels[key] || key}</td>
                  <td>{asset.status}</td>
                  <td>{assetCount(asset) || asset.reason || "Loading"}</td>
                  <td>{deploymentDataset.assets[key]?.path || asset.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {integration.sources.length > 0 && (
          <>
            <p className="note">
              Source links below provide attribution or documentation; they do
              not by themselves indicate a live feed. Current packaged asset
              availability is shown in the table above.
            </p>
            <ul>
              {integration.sources.map((item, index) => (
                <li key={item.name + index}>
                  <a href={item.url} target="_blank" rel="noopener noreferrer">
                    {item.name}
                  </a>{" "}
                  · {item.attribution}
                  {item.license ? " · " + item.license : ""}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}
