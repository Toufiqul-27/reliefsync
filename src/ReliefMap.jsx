import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  CircleMarker, TileLayer,
  Marker,
  Tooltip,
  Polyline,
  GeoJSON,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { divIcon } from "leaflet";
import "leaflet/dist/leaflet.css";
import { categories, units } from "./data";
import {
  coverage,
  states,
  position,
  directions,
  dateLabel,
} from "./operations";

const layers = [
  "Villages",
  "Relief organizations",
  "Resource availability",
  "Critical shortages",
  "Excess allocations",
  "River stations",
  "Simulated road closures",
  "Transport providers",
  "OSM road pilot",
  "Engine-calculated routes",
  "Administrative boundaries",
];
const icons = new Map();
function icon(state, glyph) {
  const [symbol, color] = states[state] || states.Unknown;
  const key = state + (glyph || symbol);
  if (!icons.has(key))
    icons.set(
      key,
      divIcon({
        className: "geo-pin",
        iconSize: [27, 27],
        iconAnchor: [13, 13],
        html:
          '<span style="background:' +
          color +
          '">' +
          (glyph || symbol) +
          "</span>",
      }),
    );
  return icons.get(key);
}
import { createGeographicDataService } from "./services/geographicDataService";
import { buildRoadGraph } from "./core/graphBuilder";
import { calculateRoute } from "./core/routingEngine";
const geo = createGeographicDataService();
function Viewport({ points, fit, focus, target }) {
  const map = useMap();
  const coords = JSON.stringify(points);
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  useEffect(() => {
    const p = JSON.parse(coords);
    if (p.length)
      map.fitBounds(p, { padding: [28, 28], maxZoom: 12, animate: false });
  }, [map, coords, fit]);
  useEffect(() => {
    if (focus) map.panTo(focus.split(",").map(Number), { animate: false });
  }, [map, focus]);
  useEffect(() => {
    if (target) map.setView(target.position, 14, { animate: false });
  }, [map, target, coords]);
  return null;
}

function Locations({ entries, select }) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const groups = new Map();
  for (const e of entries) {
    const coords = position(e.item);
    if (!coords) continue;
    const pixel = map.project(coords, zoom);
    const key =
      entries.length > 40 && zoom < map.getMaxZoom()
        ? Math.floor(pixel.x / 42) + ":" + Math.floor(pixel.y / 42)
        : e.key;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(e);
  }
  return [...groups].map(([key, group]) => {
    const e = group[0],
      clustered = group.length > 1;
    const label = clustered
      ? group.length + " locations · zoom in"
      : [e.item.name, e.state, ...e.labels].join(" · ");
    return (
      <Marker
        key={key}
        position={position(e.item)}
        title={label}
        alt={label}
        icon={icon(
          e.state,
          clustered ? String(group.length) : e.kind === "Station" ? "≈" : null,
        )}
        eventHandlers={{
          click: () =>
            clustered
              ? map.setView(position(e.item), zoom + 1, { animate: false })
              : select(e.key),
        }}
      >
        <Tooltip>{label}</Tooltip>
      </Marker>
    );
  });
}

function Details({ entry, plan }) {
  const { item, rows, kind } = entry,
    link = directions(item);
  const boat =
    item.roadStatus === "blocked" ||
    rows.some((r) => r.access === "Boat required");
  return (
    <section className="detail">
      <small>{kind.toUpperCase()}</small>
      <h2>{item.name}</h2>
      <p>
        {item.district || "District unavailable"} ·{" "}
        {item.upazila || item.place || "Locality unavailable"} ·{" "}
        {position(item)?.join(", ") || "Coordinates unavailable"}
      </p>
      {kind === "Village" && (
        <>
          <p>
            Road access ·{" "}
            {item.roadStatus === "blocked"
              ? item.roadStatusVerified === true && item.roadStatusSource
                ? "Reported closure · " + item.roadStatusSource
                : "Simulated closure · not verified"
              : item.roadStatus || "Unavailable"}
          </p>
          {rows.map((r) => (
            <div key={r.id}>
              <h3>
                {r.type} · {coverage(r)}
              </h3>
              <p>
                {r.urgency} priority · {r.access}
              </p>
              <p>
                Demand {r.qty} · Existing allocation {r.allocated} · Shortage{" "}
                {Math.max(0, r.qty - r.allocated)} · Excess{" "}
                {Math.max(0, r.allocated - r.qty)} {units[r.type]}
              </p>
              {r.sources?.map((s, i) => (
                <p key={i}>
                  {s.owner} · {s.quantity} {units[r.type]} ·{" "}
                  {{
                    planned: "Planned allocation",
                    dispatched: "Confirmed shipment",
                    delivered: "Delivered resources",
                  }[s.status] || s.status}
                </p>
              ))}
              {plan.shipments
                .filter((s) => s.needId === r.id && s.partner)
                .map((s) => (
                  <p key={s.id}>Proposed transport partner · {s.partner}</p>
                ))}
            </div>
          ))}
        </>
      )}
      {kind === "Organization" && (
        <>
          <p>
            {item.type || "Organization type unavailable"} ·{" "}
            {item.transportType || "Transport unknown"} ·{" "}
            {item.status || "Availability unreported"}
          </p>
          {rows.map((r) => (
            <p key={r.id}>
              {r.type} · {r.qty} {units[r.type]} available
            </p>
          ))}
        </>
      )}
      {kind === "Station" && (
        <>
          <p>River · {item.river || "Unknown"}</p>
          <p>
            Level · {item.waterLevel ?? "Unavailable"} {item.unit} · Danger
            level {item.dangerLevel ?? "Unavailable"} {item.unit}
          </p>
          {Number.isFinite(item.waterLevel) &&
            Number.isFinite(item.dangerLevel) && (
              <p>
                Difference from danger level ·{" "}
                {item.waterLevel - item.dangerLevel} {item.unit}
              </p>
            )}
          {item.history?.map((h, i) => (
            <p key={i}>
              {dateLabel(h.observedAt)} · {h.waterLevel ?? "Unavailable"}{" "}
              {item.unit}
            </p>
          ))}
        </>
      )}
      <p>
        Source ·{" "}
        {item.source ||
          (kind === "Station" ? "Unavailable" : "Synthetic workspace")}{" "}
        · Updated {dateLabel(item.observedAt || item.updatedAt)}
      </p>
      {link && (
        <a
          className="cta"
          href={link}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open in Google Maps ↗
        </a>
      )}
      {link && (
        <p className="note">
          {boat
            ? "Driving directions may not reach this boat-access location. "
            : ""}
          Flood safety is unverified.
        </p>
      )}
    </section>
  );
}
const defaults = {
  search: "",
  district: "All",
  resource: "All",
  urgency: "All",
};
function routePositions(route) {
  const coordinates = route?.geometry?.coordinates;
  if (route?.geometry?.type !== "LineString" || !Array.isArray(coordinates)) {
    return null;
  }
  const points = coordinates.map((point) =>
    Array.isArray(point) &&
    point.length >= 2 &&
    Number.isFinite(point[0]) &&
    Number.isFinite(point[1]) &&
    Math.abs(point[1]) <= 90 &&
    Math.abs(point[0]) <= 180
      ? [point[1], point[0]]
      : null,
  );
  return points.length >= 2 && points.every(Boolean) ? points : null;
}

export default function ReliefMap({
  data,
  plan,
  integration,
  integrationAssets,
}) {
  const [filters, filter] = useState(defaults),
    [visible, toggle] = useState([
      ...layers.slice(0, 8),
      "OSM road pilot",
      "Engine-calculated routes",
    ]),
    [selected, select] = useState(""),
    [fit, refit] = useState(0),
    [full, expand] = useState(false),
    [tiles, setTiles] = useState("Loading basemap…");
  const enabled = (l) => visible.includes(l);
  const set = (k, v) => filter({ ...filters, [k]: v });
<<<<<<< HEAD
  const entries = mapEntries(data, filters, enabled);
  const active = entries.find((e) => e.key === selected);
=======
  const typeMatch = (r) =>
    filters.resource === "All" || r.type === filters.resource;
  const entries = [];
  for (const [kind, items] of [
    ["Village", data.villages],
    ["Organization", data.organizations],
    ["Station", data.riverStations || []],
  ]) {
    for (const item of items) {
      if (
        !item.name
          .toLowerCase()
          .includes(filters.search.trim().toLowerCase()) ||
        (filters.district !== "All" &&
          (item.district || "Unspecified") !== filters.district)
      )
        continue;
      const village = kind === "Village",
        org = kind === "Organization";
      const rows = (village ? data.needs : org ? data.inventory : []).filter(
        (r) =>
          r.owner === item.name &&
          typeMatch(r) &&
          (!village ||
            filters.urgency === "All" ||
            r.urgency === filters.urgency),
      );
      if (
        village &&
        (filters.urgency !== "All" || filters.resource !== "All") &&
        !rows.length
      )
        continue;
      if (org && filters.resource !== "All" && !rows.length) continue;
      const state = village
        ? Object.keys(states).find((s) =>
            rows.some((r) => coverage(r) === s),
          ) || "Unknown"
        : org
          ? "Organization"
          : "Unknown";
      const blocked =
        village &&
        item.roadStatus === "blocked" &&
        enabled("Simulated road closures");
      const closureLabel =
        item.roadStatusVerified === true && item.roadStatusSource
          ? "Reported closure"
          : "Simulated closure · not verified";
      const shortage =
        rows.some((r) => coverage(r) === "Critical shortage") &&
        enabled("Critical shortages");
      const excess =
        rows.some((r) => coverage(r) === "Excess allocation") &&
        enabled("Excess allocations");
      const supply =
        org && rows.some((r) => r.qty > 0) && enabled("Resource availability");
      const transport =
        org &&
        /boat|road|truck|both/i.test(item.transportType) &&
        enabled("Transport providers");
      if (!(
        (village && (enabled("Villages") || shortage || excess || blocked)) ||
        (org && (enabled("Relief organizations") || supply || transport)) ||
        (kind === "Station" && enabled("River stations"))
      ))
        continue;
      entries.push({
        key: kind + ":" + item.name,
        kind,
        item,
        rows,
        state,
        labels: [
          blocked && closureLabel,
          supply && "Available inventory",
          transport && item.transportType,
          shortage && "Critical shortage",
          excess && "Excess allocation",
        ].filter(Boolean),
      });
    }
  }
>>>>>>> origin/integration/preliminary-final
  const districts = [
    ...new Set(
      [
        ...data.villages,
        ...data.organizations,
        ...(data.riverStations || []),
      ].map((x) => x.district || "Unspecified"),
    ),
  ];
  const roadAsset = integrationAssets.roads;
  const nationalAsset = integrationAssets.nationalLocations;
  const roads = roadAsset.status === "ready" ? roadAsset.data.ways : [];
  const boundaryAsset = integrationAssets.boundaries;
  const boundaries =
    boundaryAsset.status === "ready" ? boundaryAsset.data : null;
  if (filters.search.trim() && nationalAsset?.status === "ready") {
    const query = filters.search.trim().toLocaleLowerCase();
    const records = nationalAsset.data.records || [];
    for (const item of records.filter((record) => [record.name, record.nameBn].filter(Boolean).some((value) => String(value).toLocaleLowerCase().includes(query))).slice(0, 50)) {
      if (!Array.isArray(item.position) || item.position.length !== 2) continue;
      entries.push({ key: "GIS:" + item.type + ":" + item.id, kind: "GIS location", item: { ...item, source: "Geofabrik/OpenStreetMap" }, rows: [], state: "Unknown", labels: [item.type, item.adm1?.name, item.adm2?.name].filter(Boolean) });
    }
  }
  const active = entries.find((e) => e.key === selected);
  const roadLines = roads
    .map((way) => ({
      id: String(way.id),
      points: way.geometry.map((point) => [point.lat, point.lon]),
    }))
    .filter(
      (way) =>
        way.points.length > 1 &&
        way.points.every(
          (point) =>
            Number.isFinite(point[0]) &&
            Number.isFinite(point[1]) &&
            Math.abs(point[0]) <= 90 &&
            Math.abs(point[1]) <= 180,
        ),
    );
  const [index, setIndex] = useState(null);
  const [target, locate] = useState(null);
  const [blocked, block] = useState(false);
  const [facilities, setFacilities] = useState([]);
  useEffect(() => {
    let active = true;
    geo.load("nationalLocations").then(r => {
      if (active) setIndex((r.data?.records ?? []).filter(row => row.name && Array.isArray(row.position)));
    });
    geo.load("pilotFacilities").then(r => {
      if (active) setFacilities(r.data?.records ?? []);
    });
    return () => { active = false; };
  }, []);
  const hits = useMemo(() => {
    const q = filters.search.trim().normalize().toLowerCase();
    if (!q || !index) return [];
    const matches = geo.searchLocations(index, q);
    const exact = r => [r.name,r.nameBn].some(n => n?.normalize().toLowerCase() === q);
    return matches.sort((a,b) => Number(exact(b))-Number(exact(a))).slice(0,6);
  }, [filters.search, index]);
  const graph = useMemo(() => roadAsset.status === "ready" && !data.routeRequest
    ? buildRoadGraph(roadAsset.data.ways) : null, [roadAsset, data.routeRequest]);
  const pilot = useMemo(() => graph && calculateRoute(graph, {
    origin: [25.0714052,91.3992214], destination: [25.0749511,91.4109967],
    algorithm: "astar", maxSnapDistanceKm: 0.01, blockedSegments: blocked ? ["583275402"] : []
  }), [graph, blocked]);
  const routeState = pilot ? { status: "ready", data: { primary: pilot, alternatives: [], scenarios: [] } } : integration.routing;
  const routeData =
    routeState.status === "ready" ? routeState.data : null;
  const routeLines = [];
  const addRoute = (route, role, label, key) => {
    const points = routePositions(route);
    if (route.status === "ok" && points) {
      routeLines.push({
        key,
        role,
        points,
        label:
          label +
          " · " +
          route.algorithm +
          " · " +
          route.totalDistanceKm.toFixed(2) +
          " km · planning estimate",
      });
    }
  };
  if (routeData) {
    addRoute(routeData.primary, "Primary", "Primary route", "primary");
    const primaryEdges = routeData.primary.edgeIds?.join("|");
    let alternativeIndex = 0;
    routeData.alternatives.forEach((route) => {
      if (route.edgeIds?.join("|") !== primaryEdges) {
        alternativeIndex += 1;
        addRoute(
          route,
          "Alternative",
          "Alternative route " + alternativeIndex,
          "alternative-" + alternativeIndex,
        );
      }
    });
    routeData.scenarios.forEach(({ scenario, route }, index) => {
      addRoute(
        route,
        "Scenario",
        "Synthetic scenario · " + (scenario.name || index + 1),
        "scenario-" + index,
      );
    });
  }
  useEffect(() => {
    const close = (e) => {
      if (e.key === "Escape") expand(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  return (
    <section className={full ? "map-work expanded" : "map-work"}>
      <div className="sectionhead">
        <h2>Response area</h2>
        <div className="filters">
          <button
            className="quiet"
            onClick={() => {
              select("");
              locate(null); refit(fit + 1);
            }}
          >
            Fit to area
          </button>
          <button onClick={() => expand(!full)}>
            {full ? "Exit full map" : "Full map view"}
          </button>
        </div>
      </div>
      <div className="fields">
        <label>
          Find location
          <input
            type="search"
            value={filters.search}
            placeholder="Village, organization or place"
            onChange={(e) => {locate(null); set("search", e.target.value)}}
          />
        </label>
        {[
          ["District", "district", districts],
          ["Resource", "resource", categories],
          ["Urgency", "urgency", ["Normal", "High", "Critical"]],
        ].map(([label, k, options]) => (
          <label key={k}>
            {label}
            <select value={filters[k]} onChange={(e) => set(k, e.target.value)}>
              {["All", ...options].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <details className="layer-panel">
        <summary>Map layers · {visible.length} enabled</summary>
        <div className="layers">
          {layers.map((l) => (
            <label key={l}>
              <input
                type="checkbox"
                checked={enabled(l)}
                onChange={() =>
                  toggle(
                    enabled(l)
                      ? visible.filter((v) => v !== l)
                      : [...visible, l],
                  )
                }
              />
              {l}
            </label>
          ))}
        </div>
        {!data.riverStations?.length && <p>River observations unavailable.</p>}
        {roadAsset.status !== "ready" && roadAsset.status !== "loading" && (
          <p>Road dataset unavailable: {roadAsset.reason}</p>
        )}
        {boundaryAsset.status !== "ready" &&
          boundaryAsset.status !== "loading" && (
            <p>Administrative boundaries unavailable: {boundaryAsset.reason}</p>
          )}
      </details>
      {filters.search.trim() && <div className="filters" aria-label="Bangladesh places">
        {hits.map(r => <button className="quiet" key={r.id} onClick={() => locate(r)}>
          {r.name} · {r.adm2?.name || r.type}
        </button>)}
        {!hits.length && <span role="status">{!index ? "Loading places…" : index.length ? "No matching mapped place" : "Place index unavailable"}</span>}
      </div>}
      {target && <p role="status">{target.name} · OSM location only. Routing covers the Sunamganj pilot.
        {geo.nearestFacilities(facilities,target.position,3).filter(f=>f.distanceKm<20).map(f=>
          <span key={f.id}> · {f.name || f.type} ({f.distanceKm.toFixed(1)} km straight line, status unknown)</span>)}</p>}
      {pilot && <div className="filters"><button className="quiet" onClick={()=>locate({position:[25.073,91.405],name:"Sunamganj pilot"})}>View pilot route</button>
        <button aria-pressed={blocked} onClick={()=>block(!blocked)}>{blocked ? "Restore pilot road" : "Simulate pilot road closure"}</button>
        <span>Sunamganj example · {pilot.status==="ok" ? pilot.totalDistanceKm.toFixed(2)+" km" : "No route"}</span></div>}
      <MapContainer
        center={[25.045, 91.48]}
        zoom={10}
        zoomAnimation={false}
        fadeAnimation={false}
        markerZoomAnimation={false}
        scrollWheelZoom={full}
        className="map"
      >
        {target && <CircleMarker center={target.position} radius={8}><Tooltip permanent>{target.name}</Tooltip></CircleMarker>}
        <Viewport target={target}
          points={[
            ...entries.map((e) => position(e.item)).filter(Boolean),
            ...(enabled("OSM road pilot")
              ? roadLines.flatMap((road) => road.points)
              : []),
            ...(enabled("Engine-calculated routes")
              ? routeLines.flatMap((route) => route.points)
              : []),
          ]}
          fit={fit}
          focus={position(active?.item)?.join(",")}
        />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{
            load: () => setTiles((t) => (t.startsWith("Some") ? t : "")),
            tileerror: () =>
              setTiles(
                "Some basemap tiles are unavailable. Use the location directory.",
              ),
          }}
        />
        {enabled("Administrative boundaries") && boundaries && (
          <GeoJSON data={boundaries} />
        )}
        {enabled("OSM road pilot") &&
          roadLines.map((road) => (
            <Polyline
              key={road.id}
              positions={road.points}
              pathOptions={{
                color: "#667b86",
                opacity: 0.7,
                weight: 2,
              }}
              interactive={false}
            />
          ))}
        {enabled("Engine-calculated routes") &&
          routeLines.map((route) => (
            <Polyline
              key={route.key}
              positions={route.points}
              pathOptions={{
                color:
                  route.role === "Primary"
                    ? "#157154"
                    : route.role === "Alternative"
                      ? "#17679c"
                      : "#a66c08",
                weight: route.role === "Primary" ? 5 : 4,
                dashArray: route.role === "Primary" ? undefined : "7 6",
              }}
            >
              <Tooltip sticky>{route.label}</Tooltip>
            </Polyline>
          ))}
        <Locations entries={entries} select={select} />
      </MapContainer>
      <div className="legend">
        {Object.entries(states).map(([k, [s, c]]) => (
          <span key={k}>
            <b style={{ color: c }}>{s}</b> {k}
          </span>
        ))}
        {enabled("OSM road pilot") && (
          <span>
            <b style={{ color: "#667b86" }}>━</b> OSM pilot road geometry
          </span>
        )}
        {routeLines.map((route) => (
          <span key={route.key}>
            <b
              style={{
                color:
                  route.role === "Primary"
                    ? "#157154"
                    : route.role === "Alternative"
                      ? "#17679c"
                      : "#a66c08",
              }}
            >
              ━
            </b>{" "}
            {route.role} route · estimate
          </span>
        ))}
      </div>
      {tiles && <p role="status">{tiles}</p>}
      {roadAsset.status === "loading" && (
        <p role="status">Loading the OSM road pilot…</p>
      )}
      {roadAsset.status === "unavailable" && (
        <p role="alert">Road map data unavailable: {roadAsset.reason}</p>
      )}
      {roadAsset.status === "ready" && (
        <p className="note">
          {roads.length} OSM pilot ways · {roadAsset.data.metadata.attribution} ·
          source roads only; blockage and route safety are not verified.
        </p>
      )}
      {boundaryAsset.status === "ready" &&
        enabled("Administrative boundaries") && (
          <p className="note">
            {boundaries.features.length} administrative boundaries ·{" "}
            {boundaries.metadata.attribution} · {boundaries.metadata.license}
          </p>
        )}
      {routeState.status === "unavailable" && (
        <p role="status">
          Routing unavailable:{" "}
          {roadAsset.status === "unavailable"
            ? roadAsset.reason
            : roadAsset.status === "loading"
              ? "Road dataset is still loading"
              : !data.routeRequest
                ? "No route request was supplied by this workspace"
                : routeState.reason}
          . No direct connector paths are fabricated.
        </p>
      )}
      {routeData && routeData.primary.status !== "ok" && (
        <p role="status">
          Routing engine result: {routeData.primary.status}
          {routeData.primary.reason ? " · " + routeData.primary.reason : ""}
        </p>
      )}
      {routeData?.primary.status === "ok" && (
        <p className="note">
          Primary route · {routeData.primary.totalDistanceKm.toFixed(2)} km ·{" "}
          {routeData.primary.estimatedDurationMinutes.toFixed(0)} min estimated.
          All routes are planning estimates, not verified navigation.
        </p>
      )}
      <div className="sectionhead">
        <h3>Location directory · {entries.length}</h3>
        <button
          className="quiet"
          onClick={() => {
            filter(defaults);
            select("");
          }}
        >
          Reset filters
        </button>
      </div>
      <div className="directory">
        {entries.map((e) => (
          <button
            className="quiet"
            aria-pressed={selected === e.key}
            key={e.key}
            onClick={() => select(e.key)}
          >
            {e.item.name} · {e.state}
            {e.labels.length ? " · " + e.labels.join(", ") : ""}
          </button>
        ))}
      </div>
      {!entries.length && <p>No locations match these filters and layers.</p>}
      {active && <Details entry={active} plan={plan} />}
    </section>
  );
}


function mapEntries(data, filters, enabled) {
  const typeMatch = (r) =>
    filters.resource === "All" || r.type === filters.resource;
  const entries = [];
  for (const [kind, items] of [
    ["Village", data.villages],
    ["Organization", data.organizations],
    ["Station", data.riverStations || []],
  ]) {
    for (const item of items) {
      if (
        !item.name
          .toLowerCase()
          .includes(filters.search.trim().toLowerCase()) ||
        (filters.district !== "All" &&
          (item.district || "Unspecified") !== filters.district)
      )
        continue;
      const village = kind === "Village",
        org = kind === "Organization";
      const rows = (village ? data.needs : org ? data.inventory : []).filter(
        (r) =>
          r.owner === item.name &&
          typeMatch(r) &&
          (!village ||
            filters.urgency === "All" ||
            r.urgency === filters.urgency),
      );
      if (
        village &&
        (filters.urgency !== "All" || filters.resource !== "All") &&
        !rows.length
      )
        continue;
      if (org && filters.resource !== "All" && !rows.length) continue;
      const state = village
        ? Object.keys(states).find((s) =>
            rows.some((r) => coverage(r) === s),
          ) || "Unknown"
        : org
          ? "Organization"
          : "Unknown";
      const blocked =
        village &&
        item.roadStatus === "blocked" &&
        enabled("Simulated road closures");
      const closureLabel =
        item.roadStatusVerified === true && item.roadStatusSource
          ? "Reported closure"
          : "Simulated closure · not verified";
      const shortage =
        rows.some((r) => coverage(r) === "Critical shortage") &&
        enabled("Critical shortages");
      const excess =
        rows.some((r) => coverage(r) === "Excess allocation") &&
        enabled("Excess allocations");
      const supply =
        org && rows.some((r) => r.qty > 0) && enabled("Resource availability");
      const transport =
        org &&
        /boat|road|truck|both/i.test(item.transportType) &&
        enabled("Transport providers");
      if (!(
        (village && (enabled("Villages") || shortage || excess || blocked)) ||
        (org && (enabled("Relief organizations") || supply || transport)) ||
        (kind === "Station" && enabled("River stations"))
      ))
        continue;
      entries.push({
        key: kind + ":" + item.name,
        kind,
        item,
        rows,
        state,
        labels: [
          blocked && closureLabel,
          supply && "Available inventory",
          transport && item.transportType,
          shortage && "Critical shortage",
          excess && "Excess allocation",
        ].filter(Boolean),
      });
    }
  }
  return entries;
}
