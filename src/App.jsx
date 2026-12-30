import { lazy, Suspense, useState, useEffect } from "react";
import {
  Activity,
  ArrowUpRight,
  Boxes,
  ClipboardList,
  Compass,
  FileBarChart2,
  Handshake,
  LayoutDashboard,
  MapPin,
  Menu,
  Route,
  Waypoints,
  X,
} from "lucide-react";
import Records from "./Records";
import { categories, initial, status, units, organizations } from "./data";
import "./App.css";
const MapView = lazy(() => import("./ReliefMap"));
const Analytics = lazy(() =>
  import("./Analytics").then((m) => ({ default: m.Analytics })),
);
const pages = [
  ["Overview", Compass],
  ["Dashboard", LayoutDashboard],
  ["Disaster map", MapPin],
  ["Resources", Boxes],
  ["Village needs", ClipboardList],
  ["Optimization", Route],
  ["Partnerships", Handshake],
  ["Reports", FileBarChart2],
];
const descriptions = [
  "Coordinate relief across Bangladesh.",
  "Track inventory, demand and allocation across the response area.",
  "Inspect village shortages and organization locations.",
  "Manage participating organizations and their available inventory.",
  "Record local demand, urgency and access requirements.",
  "Review existing allocations and inspect a recommended distribution.",
  "Connect relief supplies with local transport capacity.",
  "Review coverage, distribution efficiency and available resources.",
];
function route() {
  return (
    pages.find(([p]) => slug(p) === location.hash.slice(1))?.[0] || "Overview"
  );
}
function slug(p) {
  return p.toLowerCase().replaceAll(" ", "-");
}
const storage = "reliefsync.demo.v1";
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(storage));
    if (d && Object.keys(initial).every((k) => Array.isArray(d[k]))) return d;
  } catch {
    /* Storage may be unavailable. */
  }
  return initial;
}
function App() {
  const [page, go] = useState(route),
    [mobile, menu] = useState(false),
    [data, setData] = useState(load),
    [notice, notify] = useState(""),
    [category, choose] = useState("Food"),
    [filter, setFilter] = useState("All");
  useEffect(() => {
    function navigate() {
      go(route());
      menu(false);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  function save(key, value, message) {
    const next = {
      ...data,
      [key]: value,
      activity: [message, ...data.activity].slice(0, 100),
    };
    setData(next);
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      notify(message);
    } catch {
      notify("Saved for this session. Browser storage is unavailable.");
    }
  }
  const mapRows = data.needs.filter(
    (r) => filter === "All" || r.type === filter,
  );
  const matches = data.needs
    .filter((r) => r.access === "Boat required" && r.qty > r.allocated)
    .flatMap((n) =>
      organizations.flatMap((org) => {
        const stock = data.inventory
          .filter((r) => r.owner === org.name && r.type === n.type)
          .reduce((s, r) => s + r.qty, 0);
        if (!stock) return [];
        return organizations
          .filter(
            (other) =>
              other.name !== org.name &&
              data.inventory.some(
                (r) =>
                  r.owner === other.name && r.type === "Transport" && r.qty > 0,
              ),
          )
          .map((other) => ({
            id: [n.id, org.name, other.name].join("|"),
            n,
            org,
            other,
            stock,
          }));
      }),
    );
  return (
    <div className="shell">
      <a
        className="skip"
        href="#workspace"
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
          {mobile ? <X /> : <Menu />}
        </button>
      </header>
      <aside className={mobile ? "open" : ""}>
        <div className="brand">
          <Waypoints /> ReliefSync
        </div>
        <div className="navlabel">WORKSPACE</div>
        <nav>
          {pages.map(([p, Icon]) => (
            <a
              key={p}
              href={"#" + slug(p)}
              aria-current={p === page ? "page" : undefined}
            >
              <Icon size={18} />
              {p}
            </a>
          ))}
        </nav>
        <footer>
          <i /> Synthetic demonstration
          <br />
          <small>Bangladesh response area</small>
          <br />
          <a href="./frontend-notes.txt">Demo and AI disclosure ↗</a>
        </footer>
      </aside>
      <main id="workspace" tabIndex="-1">
        <div className="topline">
          <span>Operations workspace / {page}</span>
          <em>Demo data</em>
        </div>
        <header className="heading">
          <small>RELIEFSYNC &nbsp; / &nbsp; FIELD OPERATIONS</small>
          <h1>{page === "Overview" ? "Relief coordination" : page}</h1>
          <p>{descriptions[pages.findIndex(([p]) => p === page)]}</p>
        </header>
        {notice && (
          <div className="notice" role="status">
            {notice}
            <button onClick={() => notify("")} aria-label="Dismiss message">
              <X size={14} />
            </button>
          </div>
        )}
        <Suspense
          fallback={<section role="status">Loading workspace…</section>}
        >
          {page === "Overview" && (
            <>
              <div className="hero">
                <div>
                  <small>SDG 17 · TARGET 17.17</small>
                  <h2>
                    Same Resources.
                    <br />
                    More Lives Reached.
                  </h2>
                  <p>
                    When multiple teams reach the same village, others can go
                    without supplies. Share what is available, see where relief
                    is needed and coordinate the next delivery.
                  </p>
                  <a className="cta" href="#dashboard">
                    Open dashboard <ArrowUpRight size={17} />
                  </a>
                </div>
                <div className="heroart" aria-hidden="true">
                  <Waypoints size={130} strokeWidth={1} />
                </div>
              </div>
              <h2>Response workspace</h2>
              <div className="cards">
                {[
                  [
                    "Disaster map",
                    "Locate critical shortages and nearby partners.",
                    MapPin,
                  ],
                  [
                    "Optimization",
                    "Compare current and proposed allocations.",
                    Route,
                  ],
                  [
                    "Partnerships",
                    "Pair relief supplies with transport.",
                    Handshake,
                  ],
                ].map(([p, t, Icon]) => (
                  <a className="tile" href={"#" + slug(p)} key={p}>
                    <Icon />
                    <h3>{p} ↗</h3>
                    <p>{t}</p>
                  </a>
                ))}
              </div>
              <section>
                <h2>Partnerships for the Goals</h2>
                <p>
                  ReliefSync supports UN Target 17.17 by helping public
                  authorities and civil society organizations coordinate
                  resources during floods.
                </p>
              </section>
            </>
          )}
          {["Dashboard", "Optimization", "Reports"].includes(page) && (
            <Analytics key={page} {...{ page, data, category, choose }} />
          )}
          {["Resources", "Village needs"].includes(page) && (
            <Records
              key={page}
              needs={page === "Village needs"}
              {...{ data, save }}
            />
          )}
          {page === "Disaster map" && (
            <section>
              <div className="sectionhead">
                <h2>Response area</h2>
                <select
                  aria-label="Map resource"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  {["All", ...categories].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </div>
              <MapView rows={mapRows} />
              <h3>Location directory</h3>
              {mapRows.map((r) => (
                <p key={r.id}>
                  <b>{r.owner}</b> · {r.type} · {r.allocated}/{r.qty}{" "}
                  {units[r.type]} · {status(r)}
                </p>
              ))}
              {!mapRows.length && <p>No village needs match this filter.</p>}
              {organizations.map((o) => (
                <p key={o.name}>
                  {o.name} · {o.place}
                </p>
              ))}
            </section>
          )}
          {page === "Partnerships" && (
            <>
              <p className="note">
                Demo suggestions pair available stock with boat transport for
                villages with an unmet need. Requests are stored in this
                browser.
              </p>
              {matches.map(({ id, n, org, other, stock }) => (
                <section key={id}>
                  <small>
                    {n.owner} · {n.urgency} urgency
                  </small>
                  <h2>
                    {org.name} + {other.name}
                  </h2>
                  <p>
                    {org.name} can contribute up to{" "}
                    {Math.min(stock, n.qty - n.allocated)} {units[n.type]} of{" "}
                    {n.type.toLowerCase()}. {other.name} has transport capacity
                    for boat access.
                  </p>
                  <button
                    disabled={data.requests.includes(id)}
                    onClick={() =>
                      save(
                        "requests",
                        [...data.requests, id],
                        "Partnership requested for " + n.owner,
                      )
                    }
                  >
                    <Activity size={16} />
                    {data.requests.includes(id)
                      ? "Requested"
                      : "Request partnership"}
                  </button>
                </section>
              ))}
              {!matches.length && (
                <section>
                  No complementary resources match current boat-access needs.
                </section>
              )}
            </>
          )}
        </Suspense>
      </main>
    </div>
  );
}
export default App;
