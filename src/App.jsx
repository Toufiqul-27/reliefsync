import { lazy, Suspense, useState, useEffect } from "react";
import {
  Activity,
  Boxes,
  ClipboardList,
  Compass,
  FileBarChart2,
  Handshake,
  LayoutDashboard,
  MapPin,
  Menu,
  Route,
  Shield,
  ClipboardCheck,
  Waypoints,
  X,
} from "lucide-react";
import Records from "./Records";
import { initial } from "./data";
import Overview from "./Overview";
import Missions from "./Missions";
import Boundary from "./Boundary";
const Simulation = lazy(() => import("./Simulation"));
const AdminPanel = lazy(() => import("./AdminPanel"));
const ModeratorPanel = lazy(() => import("./ModeratorPanel"));
import { fetchDemo } from "./supabase.js";
import { useWorkspaceIntegration } from "./services/useWorkspaceIntegration.js";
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
  ["Simulation", Activity],
  ["Reports", FileBarChart2],
  ["Admin panel", Shield],
  ["Moderator panel", ClipboardCheck],
];
const descriptions = [
  "From Flood Intelligence to Coordinated Action.",
  "Track inventory, demand and allocation across the response area.",
  "Inspect village shortages and organization locations.",
  "Manage participating organizations and their available inventory.",
  "Record local demand, urgency and access requirements.",
  "Review existing allocations and inspect a recommended distribution.",
  "Connect relief supplies with local transport capacity.",
  "Explore disruptions and resource changes in an isolated scenario.",
  "Review coverage, distribution efficiency and available resources.",
  "Review organization, inventory, demand and data-source summaries.",
  "Review browser-local partnership requests and projected allocations.",
];
function route() {
  return (
    pages.find(
      ([p]) => slug(p) === location.hash.slice(1).split("/")[0],
    )?.[0] || "Overview"
  );
}
function slug(p) {
  return p.toLowerCase().replaceAll(" ", "-");
}
const storage = "reliefsync.demo.v2";
function load() {
  try {
    const d = JSON.parse(
      localStorage.getItem(storage) ||
        localStorage.getItem("reliefsync.demo.v1"),
    );
    if (
      d &&
      ["inventory", "needs", "requests", "activity"].every((k) =>
        Array.isArray(d[k]),
      )
    ) {
      // Older local drafts remain editable, but edited allocation totals without
      // traceable provenance cannot be reclaimed by the planner.
      return {
        ...initial,
        ...d,
        needs: d.needs.map((n) => ({
          ...n,
          sources:
            n.sources ||
            initial.needs.find(
              (r) =>
                r.id === n.id &&
                r.owner === n.owner &&
                r.type === n.type &&
                r.allocated === n.allocated,
            )?.sources ||
            [],
        })),
      };
    }
  } catch {
    /* Storage may be unavailable. */
  }
  return null;
}
function App() {
  const [page, go] = useState(route),
    [mobile, menu] = useState(false),
    [workspace, setWorkspace] = useState(load),
    [backend, setBackend] = useState({ state: "loading", data: null }),
    [revision, refresh] = useState(0),
    [notice, notify] = useState(""),
    [category, choose] = useState("Food");
  useEffect(() => {
    function navigate() {
      go(route());
      menu(false);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    fetchDemo({ signal: controller.signal }).then(
      (result) => {
        if (!controller.signal.aborted)
          setBackend({ state: "online", data: result });
      },
      () => {
        if (!controller.signal.aborted)
          setBackend({ state: "offline", data: null });
      },
    );
    return () => controller.abort();
  }, [revision]);
  const data = workspace || backend.data || initial;
  const { assets: integrationAssets, snapshot: integration } =
    useWorkspaceIntegration(data);
  const plan = integration.distribution.data;
  const source = workspace
    ? "Browser draft"
    : backend.state === "online"
      ? "Supabase demo"
      : backend.state === "loading"
        ? "Connecting"
        : "Bundled demo";
  function resetDemo() {
    if (
      workspace &&
      !window.confirm(
        "Reset your browser draft and reload the original demo? Local changes will be lost.",
      )
    )
      return;
    try {
      localStorage.removeItem(storage);
      localStorage.removeItem("reliefsync.demo.v1");
    } catch {
      /* The workspace can still be reset in memory. */
    }
    setWorkspace(null);
    setBackend({ state: "loading", data: null });
    refresh((n) => n + 1);
    notify("Reloading the database demo.");
  }
  function save(key, value, message) {
    const next = {
      ...data,
      [key]: value,
      editedAt: new Date().toISOString(),
      activity: [message, ...data.activity].slice(0, 100),
    };
    setWorkspace(next);
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      notify(message);
    } catch {
      notify("Saved for this session. Browser storage is unavailable.");
    }
  }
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
          <a href="./docs/">Docs & AI disclosure ↗</a>
        </footer>
      </aside>
      <main id="workspace" tabIndex="-1">
        <div className="topline">
          <span>Operations workspace / {page}</span>
          <em>
            {workspace
              ? "Browser draft"
              : backend.state === "online"
                ? "Supabase demo"
                : backend.state === "loading"
                  ? "Connecting…"
                  : "Offline demo"}
          </em>
        </div>
        <header className="heading">
          <small>RELIEFSYNC &nbsp; / &nbsp; FIELD OPERATIONS</small>
          <h1>{page === "Overview" ? "Operations overview" : page}</h1>
          <p>{descriptions[pages.findIndex(([p]) => p === page)]}</p>
        </header>
        <div className="note" role="status">
          {backend.state === "online"
            ? "Supabase: connected to the read-only synthetic dataset."
            : backend.state === "loading"
              ? workspace
                ? "Checking Supabase; your saved browser draft remains active."
                : "Loading the Supabase dataset; the bundled sample is available."
              : workspace
                ? "Supabase unavailable. Continuing with your saved browser draft."
                : "Supabase unavailable. Using the bundled synthetic fallback."}{" "}
          Edits and partnership requests stay in this browser.{" "}
          <button className="quiet" onClick={resetDemo}>
            Reload demo data
          </button>
        </div>
        <details className="provenance">
          <summary>Data sources and limitations</summary>
          <ul>
            {Object.entries(integration.disclosures).map(([key, value]) => (
              <li key={key}>
                <b>{key}:</b> {value}
              </li>
            ))}
          </ul>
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
        </details>
        {notice && (
          <div className="notice" role="status">
            {notice}
            <button onClick={() => notify("")} aria-label="Dismiss message">
              <X size={14} />
            </button>
          </div>
        )}
        <Boundary key={page}>
          <Suspense
            fallback={
              <section className="skeleton" role="status">
                Loading workspace…
              </section>
            }
          >
            {page === "Overview" && (
              <Overview {...{ data, plan, source, integrationAssets }} />
            )}
            {["Dashboard", "Optimization", "Reports"].includes(page) && (
              <Analytics
                key={page}
                {...{ page, data, category, choose, plan, integration }}
              />
            )}
            {["Resources", "Village needs"].includes(page) && (
              <Records
                key={page}
                needs={page === "Village needs"}
                {...{ data, save }}
              />
            )}
            {page === "Disaster map" && (
              <MapView {...{ data, plan, integration, integrationAssets }} />
            )}
            {page === "Simulation" && (
              <Simulation data={data} integrationAssets={integrationAssets} />
            )}
            {page === "Partnerships" && (
              <Missions {...{ data, plan, save, integration }} />
            )}
            {page === "Admin panel" && (
              <AdminPanel
                {...{
                  data,
                  plan,
                  integration,
                  integrationAssets,
                  source,
                  backendState: backend.state,
                }}
              />
            )}
            {page === "Moderator panel" && (
              <ModeratorPanel {...{ data, plan, save }} />
            )}
          </Suspense>
        </Boundary>
      </main>
    </div>
  );
}
export default App;
