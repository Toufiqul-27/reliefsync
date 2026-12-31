import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Tooltip,
  Popup,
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
  "Routing engine paths",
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
function Viewport({ points, fit, focus }) {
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
        {!clustered && <Popup><strong>{e.item.name}</strong><p>{e.state}{e.labels.includes("Simulated road closure") ? " · Simulated road closure" : ""}</p><button onClick={()=>document.getElementById("location-detail")?.scrollIntoView({block:"start"})}>View location details</button></Popup>}
      </Marker>
    );
  });
}

function Details({ entry, plan, choose }) {
  const { item, rows, kind } = entry,
    link = directions(item);
  const boat =
    item.roadStatus === "blocked" ||
    rows.some((r) => r.access === "Boat required");
  return (
    <section className="detail" id="location-detail">
      <small>{kind.toUpperCase()}</small>
      <h2>{item.name}</h2>
      <p>
        {item.district || "District unavailable"} ·{" "}
        {item.upazila || item.place || "Locality unavailable"} ·{" "}
        {position(item)?.join(", ") || "Coordinates unavailable"}
      </p>
      {kind === "Village" && (
        <>
          <p>Simulated road access · {item.roadStatus || "Unavailable"}</p>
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
              {r.qty > r.allocated && <a className="cta" href="#optimization/run" onClick={()=>choose(r.type)}>Optimize {r.type.toLowerCase()} allocation</a>}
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
export default function ReliefMap({ data, plan, choose }) {
  const [filters, filter] = useState(defaults),
    [visible, toggle] = useState(layers.slice(0, 9)),
    [selected, select] = useState(""),
    [fit, refit] = useState(0),
    [full, expand] = useState(false),
    [tiles, setTiles] = useState("Loading basemap…");
  const enabled = (l) => visible.includes(l);
  const set = (k, v) => filter({ ...filters, [k]: v });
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
        village && item.roadStatus === "blocked" && enabled("Simulated road closures");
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
          blocked && "Simulated road closure",
          supply && "Available inventory",
          transport && item.transportType,
          shortage && "Critical shortage",
          excess && "Excess allocation",
        ].filter(Boolean),
      });
    }
  }
  const active = entries.find((e) => e.key === selected);
  const districts = [
    ...new Set(
      [
        ...data.villages,
        ...data.organizations,
        ...(data.riverStations || []),
      ].map((x) => x.district || "Unspecified"),
    ),
  ];
  const routes = (data.routes || [])
    .map((r) => {
      const points =
        r.geometry?.type === "LineString" &&
        Array.isArray(r.geometry.coordinates)
          ? r.geometry.coordinates.map((p) =>
              Array.isArray(p) ? position({ position: [p[1], p[0]] }) : null,
            )
          : null;
      const dest = data.villages.find((v) => v.id === r.destinationId),
        source = data.organizations.find((o) => o.id === r.originId);
      if (!points?.length || points.length < 2 || !points.every(Boolean))
        return null;
      return {
        ...r,
        points,
        label: [
          r.status,
          r.transportMode,
          r.verified ? "Verified geometry" : "Unverified geometry",
          Number.isFinite(r.distanceKm) && r.distanceKm + " km",
          Number.isFinite(r.durationMinutes) && r.durationMinutes + " min",
          r.costLabel,
        ]
          .filter(Boolean)
          .join(" · "),
        dest,
        source,
      };
    })
    .filter(Boolean);
  const lines = routes.filter(
    (r) =>
      (filters.district === "All" ||
        (r.dest?.district || "Unspecified") === filters.district) &&
      (!filters.search ||
        [r.dest?.name, r.source?.name].some((s) =>
          s?.toLowerCase().includes(filters.search.toLowerCase()),
        )) &&
      ((filters.resource === "All" && filters.urgency === "All") ||
        data.needs.some(
          (n) =>
            n.owner === r.dest?.name &&
            typeMatch(n) &&
            (filters.urgency === "All" || n.urgency === filters.urgency),
        )),
  );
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
              refit(fit + 1);
            }}
          >
            Fit to area
          </button>
          <button onClick={() => expand(!full)}>
            {full ? "Exit full map" : "Full map view"}
          </button>
        </div>
      </div>
      <div className="filters"><button className="quiet" onClick={()=>{const candidate=entries.find(e=>e.kind==="Village" && e.state==="Critical shortage") || entries.find(e=>e.kind==="Village" && e.rows.some(r=>r.qty>r.allocated)); if(candidate){select(candidate.key);requestAnimationFrame(()=>document.getElementById("location-detail")?.scrollIntoView({block:"start"}));}}} disabled={!entries.some(e=>e.kind==="Village" && e.rows.some(r=>r.qty>r.allocated))}>Inspect a resource shortage</button></div>
      <div className="fields">
        <label>
          Find location
          <input
            type="search"
            value={filters.search}
            placeholder="Village or organization"
            onChange={(e) => set("search", e.target.value)}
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
        {!data.boundaries && <p>Administrative boundaries unavailable.</p>}
      </details>
      <MapContainer
        center={[25.045, 91.48]}
        zoom={10}
        zoomAnimation={false}
        fadeAnimation={false}
        markerZoomAnimation={false}
        scrollWheelZoom={full}
        className="map"
      >
        <Viewport
          points={[
            ...entries.map((e) => position(e.item)).filter(Boolean),
            ...(enabled("Routing engine paths")
              ? lines.flatMap((r) => r.points)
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
        {enabled("Administrative boundaries") && data.boundaries && (
          <GeoJSON data={data.boundaries} />
        )}
        {enabled("Routing engine paths") &&
          lines.map((r) => (
            <Polyline
              key={r.id}
              positions={r.points}
              pathOptions={{
                color:
                  r.status === "blocked"
                    ? "#b12838"
                    : r.transportMode === "boat"
                      ? "#17679c"
                      : "#157154",
                dashArray: r.verified ? undefined : "7 6",
              }}
            >
              <Tooltip sticky>{r.label}</Tooltip>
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
      </div>
      {tiles && <p role="status">{tiles}</p>}
      {enabled("Routing engine paths") && (
        <p>
          {lines.length ? "Routing-engine geometry. Dashed paths are unverified. Flood safety requires field confirmation." : routes.length ? "No routing-engine paths match these filters." : "No routing-engine geometry supplied. Routes are unavailable."}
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
      {active && <Details entry={active} plan={plan} choose={choose} />}
    </section>
  );
}
