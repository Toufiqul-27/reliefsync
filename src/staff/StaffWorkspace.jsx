import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Menu, PanelLeftClose, Waypoints } from "lucide-react";
import { actionsFor, navigation, permitted, stale } from "./access.js";
import { modules, field, filterRows } from "./modules.js";
import { client, useRemote } from "./useRemote.js";
import { Confirmation, Dialog } from "./Dialogs.jsx";
import "./staff.css";

const StaffMap = lazy(() => import("./StaffMap"));
const previewData = import.meta.env.DEV ? () => import("./fixtures.js") : null;
function Loading() {
  return (
    <section className="skeleton" role="status">
      Loading workspace…
    </section>
  );
}
function AccessMessage({ title, message, retry }) {
  return (
    <section>
      <h2>{title}</h2>
      <p>{message}</p>
      <div className="filters">
        {retry && <button onClick={retry}>Check again</button>}
        <a className="quiet staff-link" href="#overview">
          Public workspace
        </a>
      </div>
    </section>
  );
}

function exportRows(rows, schema) {
  const records = rows.map((row) =>
    Object.fromEntries(
      ["id", ...schema.columns, ...(schema.details || [])].map((key) => [
        key,
        field(row, key),
      ]),
    ),
  );
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(records, null, 2)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = "reliefsync-audit.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ReviewImage({ route, row }) {
  const load = useCallback(
    (signal) => client.evidence(route, row, signal),
    [route, row],
  );
  const { data, error } = useRemote(load);
  const imageRef = useRef(null);
  useEffect(() => {
    if (!data) return;
    const objectUrl = URL.createObjectURL(data);
    imageRef.current.src = objectUrl;
    return () => URL.revokeObjectURL(objectUrl);
  }, [data]);
  if (error) return <p role="alert">Review image unavailable.</p>;
  return data ? (
    <img ref={imageRef} alt={"Field evidence for submission " + row.id} />
  ) : (
    <p role="status">Loading evidence…</p>
  );
}

function Queue({ route, session, snapshot, refresh, onDenied }) {
  const key = route.module || "overview";
  const schema = modules[key];
  const [query, search] = useState("");
  const [filters, filter] = useState({});
  const [page, paginate] = useState(0);
  const [selected, select] = useState(null);
  const [action, choose] = useState("");
  const [requiresRefresh, requireRefresh] = useState(false);
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const expired = requiresRefresh || stale(snapshot, now);
  const rows = filterRows(snapshot.rows, schema, query, filters);
  const pages = Math.max(1, Math.ceil(rows.length / 10));
  const index = Math.min(page, pages - 1);
  const detailFields = [...schema.columns, ...(schema.details || [])];
  return (
    <>
      <div className="staff-meta">
        <span>
          {route.preview ? "Synthetic development fixtures" : "Staff service"} ·{" "}
          {snapshot.asOf || "Update time unavailable"}
        </span>
        <button className="quiet" onClick={() => refresh()}>
          Refresh
        </button>
      </div>
      {expired && (
        <p role="status" className="note">
          Data is stale or its freshness is unknown. Refresh to enable changes.
        </p>
      )}
      {key === "overview" ? (
        <div className="metrics">
          {rows.map((row) => (
            <article key={row.id}>
              <span>{field(row, "Indicator")}</span>
              <strong>{field(row, "Value")}</strong>
              <small>{field(row, "Scope")}</small>
            </article>
          ))}
          {!rows.length && <p>No overview indicators available.</p>}
        </div>
      ) : (
        <section>
          {key === "reports" && (
            <p>
              Flags identify submissions for human review. Inspect the evidence
              before recording a finding.
            </p>
          )}
          <div className="filters">
            <label>
              Search
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  search(e.target.value);
                  paginate(0);
                }}
                placeholder="Name, ID or keyword"
              />
            </label>
            {(schema.filters || []).map((key) => (
              <label key={key}>
                {key}
                <select
                  value={filters[key] || ""}
                  onChange={(e) => {
                    filter({ ...filters, [key]: e.target.value });
                    paginate(0);
                  }}
                >
                  <option value="">All</option>
                  {[...new Set(snapshot.rows.map((row) => field(row, key)))]
                    .sort()
                    .map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                </select>
              </label>
            ))}
          </div>
          {key === "disasters" && (
            <Suspense fallback={<Loading />}>
              <StaffMap rows={rows} />
              <p className="note">
                Orange markers indicate a reported resource shortage. Select a
                marker to inspect access and supply details.
              </p>
            </Suspense>
          )}
          <div className="sectionhead">
            <h2>
              {rows.length} {rows.length === 1 ? "record" : "records"}
            </h2>
            {key === "audit-logs" && snapshot.canExport === true && (
              <button
                className="quiet"
                onClick={() => exportRows(rows, schema)}
              >
                Export filtered history
              </button>
            )}
          </div>
          {rows.length ? (
            <div className="scroll">
              <table aria-label={route.title}>
                <thead>
                  <tr>
                    {schema.columns.map((k) => (
                      <th key={k} scope="col">
                        {k}
                      </th>
                    ))}
                    <th scope="col">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(index * 10, (index + 1) * 10).map((row) => (
                    <tr key={row.id}>
                      {schema.columns.map((k) => (
                        <td key={k}>
                          <span className="mobile-field" aria-hidden="true">
                            {k}
                          </span>
                          {[
                            "Status",
                            "Verification",
                            "Priority",
                            "Severity",
                          ].includes(k) ? (
                            <em data-status={field(row, k)}>{field(row, k)}</em>
                          ) : (
                            field(row, k)
                          )}
                        </td>
                      ))}
                      <td>
                        <button
                          className="quiet"
                          aria-label={"Inspect " + row.id}
                          onClick={() => select(row)}
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p role="status">
              {snapshot.rows.length
                ? "No records match these filters."
                : "No records available."}
            </p>
          )}
          {pages > 1 && (
            <div className="filters">
              <button disabled={!index} onClick={() => paginate(index - 1)}>
                Previous
              </button>
              Page {index + 1} of {pages}
              <button
                disabled={index + 1 >= pages}
                onClick={() => paginate(index + 1)}
              >
                Next
              </button>
            </div>
          )}
        </section>
      )}
      {selected && (
        <Dialog
          drawer
          title={field(selected, schema.columns[0])}
          onClose={() => select(null)}
        >
          <p>Record {selected.id}</p>
          <dl>
            {detailFields.map((k) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{field(selected, k)}</dd>
              </div>
            ))}
          </dl>
          {selected.hasReviewImage === true && !route.preview && (
            <ReviewImage route={route} row={selected} />
          )}
          {key === "incidents" && (
            <Suspense fallback={<Loading />}>
              <StaffMap rows={[selected]} />
            </Suspense>
          )}
          <div className="filters">
            {actionsFor(route, selected, session).map((name) => (
              <button
                disabled={expired || selected.version == null}
                key={name}
                onClick={() => choose(name)}
              >
                {name}
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {action && selected && (
        <Confirmation
          {...{ route, session, row: selected, action, onDenied, expired }}
          onFailure={() => requireRefresh(true)}
          onClose={() => choose("")}
          onCommit={() => {
            choose("");
            select(null);
            refresh("Change confirmed and recorded in the audit history.");
          }}
        />
      )}
    </>
  );
}

function Module({ route, session, onDenied }) {
  const [revision, reload] = useState(0);
  const [notice, notify] = useState("");
  const load = useCallback(
    async (signal) =>
      route.preview
        ? (await previewData()).fixture(route)
        : client.read(route, signal),
    [route],
  );
  const { data, error } = useRemote(load, revision);
  function refresh(message = "") {
    notify(message);
    reload((n) => n + 1);
  }
  return (
    <>
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {error ? (
        <AccessMessage
          title={
            error.status === 403 ? "Access denied" : "Staff records unavailable"
          }
          message={error.message}
          retry={() => refresh()}
        />
      ) : data ? (
        <Queue {...{ route, session, snapshot: data, refresh, onDenied }} />
      ) : (
        <Loading />
      )}
    </>
  );
}

export default function StaffWorkspace({ route, identity, recheck }) {
  const [mobile, menu] = useState(false);
  const [collapsed, collapse] = useState(false);
  const [denial, deny] = useState(null);
  const loadPreview = useCallback(
    async () =>
      route.preview ? (await previewData()).previewIdentity(route.area) : null,
    [route],
  );
  const preview = useRemote(loadPreview);
  const { data: session, error } = route.preview ? preview : identity;
  const links = session ? navigation(session, route.area) : [];
  const heading = route.area === "admin" ? "Administration" : "Moderation";
  return (
    <div className={"shell staff" + (collapsed ? " collapsed" : "")}>
      <a
        className="skip"
        href="#staff-main"
        onClick={(e) => {
          e.preventDefault();
          document.querySelector("main").focus();
        }}
      >
        Skip navigation
      </a>
      <header className="mobile">
        <b>ReliefSync</b>
        <button
          aria-label="Toggle navigation"
          aria-expanded={mobile}
          onClick={() => menu(!mobile)}
        >
          <Menu />
        </button>
      </header>
      <aside className={mobile ? "open" : ""}>
        <div className="brand">
          <Waypoints /> ReliefSync
        </div>
        <div className="navlabel">{heading.toUpperCase()}</div>
        <nav aria-label={heading}>
          {links.map((link) => (
            <a
              key={link.path}
              aria-current={link.module === route.module ? "page" : undefined}
              href={"#" + (route.preview ? "preview/" : "") + link.path}
            >
              {link.title}
            </a>
          ))}
          <a href="#overview">Public workspace</a>
        </nav>
      </aside>
      <main id="staff-main" tabIndex="-1">
        <div className="topline">
          <button
            className="quiet sidebar-switch"
            aria-expanded={!collapsed}
            aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
            onClick={() => collapse(!collapsed)}
          >
            <PanelLeftClose size={17} />
          </button>
          <span>{heading}</span>
          <em>{route.preview ? "Development preview" : "Staff workspace"}</em>
        </div>
        <header className="heading">
          <h1>{route.title || "Page unavailable"}</h1>
        </header>
        {!route.title ? (
          <AccessMessage
            title="Page unavailable"
            message="This workspace page does not exist."
          />
        ) : denial || error ? (
          <AccessMessage
            title={
              [401, 403].includes((denial || error).status)
                ? "Access denied"
                : "Staff service unavailable"
            }
            message={(denial || error).message}
            retry={() => {
              deny(null);
              recheck();
            }}
          />
        ) : !session ? (
          <Loading />
        ) : !permitted(session, route) ? (
          <AccessMessage
            title="Access denied"
            message="Your role or permissions do not include this page."
          />
        ) : (
          <Module route={route} session={session} onDenied={deny} />
        )}
      </main>
    </div>
  );
}
