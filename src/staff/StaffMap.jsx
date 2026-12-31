import { CircleMarker, MapContainer, TileLayer, Tooltip } from "react-leaflet";
import { field } from "./modules.js";
import "leaflet/dist/leaflet.css";
export default function StaffMap({ rows }) {
  const points = rows.filter(
    (row) =>
      Array.isArray(row.position) &&
      row.position.length === 2 &&
      row.position.every(Number.isFinite) &&
      Math.abs(row.position[0]) <= 90 &&
      Math.abs(row.position[1]) <= 180,
  );
  if (!points.length)
    return <p>Map coordinates unavailable for this selection.</p>;
  return (
    <MapContainer
      key={JSON.stringify(points.map((row) => row.position))}
      bounds={points.map((row) => row.position)}
      boundsOptions={{ maxZoom: 12, padding: [20, 20] }}
      className="map"
      aria-label="Incident locations"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="&copy; OpenStreetMap contributors"
      />
      {points.map((row) => (
        <CircleMarker
          key={row.id}
          center={row.position}
          radius={9}
          pathOptions={{
            color: row.shortageQuantity > 0 ? "#a64720" : "#236385",
          }}
        >
          <Tooltip>
            {row.Incident} · {row.status}
            {row.Shortage && (
              <>
                <br />
                Resource shortage: {field(row, "Shortage")}
              </>
            )}
            {row.Transport && (
              <>
                <br />
                Transport: {field(row, "Transport")}
              </>
            )}
          </Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}
