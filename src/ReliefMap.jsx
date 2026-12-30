import { useState } from "react";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { status, units } from "./data";
const colors = {
  Fulfilled: "#228555",
  Partial: "#cc951d",
  Critical: "#ce5047",
  Organization: "#345b92",
};
export default function ReliefMap({ rows, organizations, villages }) {
  const [tiles, setTiles] = useState("Loading map tiles…");
  return (
    <>
      <MapContainer
        center={[25.045, 91.48]}
        zoom={10}
        scrollWheelZoom={false}
        className="map"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{
            tileload: () => setTiles(""),
            tileerror: () =>
              setTiles(
                "Some map tiles are unavailable. Use the location list below.",
              ),
          }}
        />
        {villages.map((v) => {
          const list = rows.filter((r) => r.owner === v.name);
          if (!list.length) return null;
          const state = ["Critical", "Partial", "Fulfilled"].find((s) =>
            list.some((r) => status(r) === s),
          );
          return (
            <CircleMarker
              key={v.name}
              center={v.position}
              radius={10}
              pathOptions={{
                color: "white",
                fillColor: colors[state],
                fillOpacity: 1,
                weight: 3,
              }}
            >
              <Popup>
                <b>{v.name}</b>
                {list.map((r) => (
                  <p key={r.id}>
                    {r.type} · {r.allocated}/{r.qty} {units[r.type]} ·{" "}
                    {status(r)}
                  </p>
                ))}
              </Popup>
            </CircleMarker>
          );
        })}
        {organizations.map((o) => (
          <CircleMarker
            key={o.name}
            center={o.position}
            radius={6}
            pathOptions={{ color: colors.Organization, fillOpacity: 1 }}
          >
            <Popup>
              {o.name} · {o.place}
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>
      <div className="legend">
        {Object.entries(colors).map(([k, c]) => (
          <span key={k}>
            <i style={{ background: c }} />
            {k}
          </span>
        ))}
      </div>
      {tiles && <small role="status">{tiles}</small>}
    </>
  );
}
