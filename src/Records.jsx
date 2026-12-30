import { useState } from "react";
import { Plus, Search, Pencil } from "lucide-react";
import { categories, organizations, villages, units } from "./data";
export default function Records({ needs = false, data, save }) {
  const key = needs ? "needs" : "inventory",
    owners = (needs ? villages : organizations).map((x) => x.name);
  const [draft, edit] = useState(null),
    [query, search] = useState(""),
    [category, filter] = useState("All");
  const rows = data[key].filter(
    (r) =>
      (category === "All" || r.type === category) &&
      r.owner.toLowerCase().includes(query.toLowerCase()),
  );
  const duplicate = draft && data[key].some(row => row.id !== draft.id && row.owner === draft.owner && row.type === draft.type);
  const field = (k, value) => edit({ ...draft, [k]: value });
  const select = (label, k, values) => (
    <label>
      {label}
      <select value={draft[k]} onChange={(e) => field(k, e.target.value)}>
        {values.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
  function submit(e) {
    e.preventDefault();
    if (duplicate) return;
    const item = {
      ...draft,
      id: draft.id || crypto.randomUUID(),
      qty: Number(draft.qty),
    };
    if (needs) item.allocated = Number(draft.allocated);
    const next = draft.id
      ? data[key].map((r) => (r.id === item.id ? item : r))
      : [...data[key], item];
    save(
      key,
      next,
      (draft.id ? "Updated " : "Added ") +
        item.type.toLowerCase() +
        " record for " +
        item.owner,
    );
    edit(null);
  }
  return (
    <>
      {!needs && (
        <div className="cards">
          {organizations.map((o) => (
            <article key={o.name}>
              <small>PARTICIPATING ORGANIZATION</small>
              <h3>{o.name}</h3>
              <p>{o.place}</p>
            </article>
          ))}
        </div>
      )}
      <section>
        <div className="sectionhead">
          <h2>{needs ? "Village needs" : "Available inventory"}</h2>
          <button
            onClick={() =>
              edit({
                owner: owners[0],
                type: "Food",
                qty: "",
                ...(needs
                  ? { urgency: "Normal", access: "Road", allocated: 0 }
                  : {}),
              })
            }
          >
            <Plus size={16} /> Add {needs ? "need" : "resource"}
          </button>
        </div>
        {draft && (
          <form onSubmit={submit}>
            <h3>
              {draft.id ? "Edit" : "New"} {needs ? "need" : "resource"}
            </h3>
            <div className="fields">
              {select(needs ? "Village" : "Organization", "owner", owners)}
              {select("Resource", "type", categories)}
              <label>
                Quantity ({units[draft.type]})
                <input
                  autoFocus
                  required
                  type="number"
                  step="1"
                  min={needs ? 1 : 0}
                  max="99999999"
                  value={draft.qty}
                  onChange={(e) => field("qty", e.target.value)}
                />
              </label>
              {needs && (
                <>
                  {select("Urgency", "urgency", ["Normal", "High", "Critical"])}
                  {select("Access", "access", [
                    "Road",
                    "Boat required",
                    "Limited road access",
                  ])}
                  <label>
                    Existing allocation
                    <input
                      required
                      type="number"
                      min="0"
                      step="1"
                      max="99999999"
                      value={draft.allocated}
                      onChange={(e) => field("allocated", e.target.value)}
                    />
                  </label>
                </>
              )}
            </div>
            <p role="status">{duplicate ? "This owner already has a record for this resource. Edit the existing row or select a different combination." : ""}</p>
            <button disabled={Boolean(duplicate)}>Save record</button>{" "}
            <button type="button" className="quiet" onClick={() => edit(null)}>
              Cancel
            </button>
          </form>
        )}
        <div className="filters">
          <label>
            <Search size={16} />
            <input
              aria-label="Search by name"
              placeholder={needs ? "Search villages" : "Search organizations"}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <select
            aria-label="Resource filter"
            value={category}
            onChange={(e) => filter(e.target.value)}
          >
            {["All", ...categories].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  needs ? "Village" : "Organization",
                  "Resource",
                  "Quantity",
                  ...(needs
                    ? ["Allocated", "Remaining", "Urgency", "Access"]
                    : []),
                  "Edit",
                ].map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.owner}</td>
                  <td>{r.type}</td>
                  <td>
                    {r.qty} {units[r.type]}
                  </td>
                  {needs && (
                    <>
                      <td>{r.allocated}</td>
                      <td>{Math.max(0, r.qty - r.allocated)}</td>
                      <td>{r.urgency}</td>
                      <td>{r.access}</td>
                    </>
                  )}
                  <td>
                    <button
                      className="quiet"
                      aria-label={"Edit " + r.owner + " " + r.type}
                      onClick={() => edit({ ...r })}
                    >
                      <Pencil size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!rows.length && <p>No records match these filters.</p>}
      </section>
    </>
  );
}
