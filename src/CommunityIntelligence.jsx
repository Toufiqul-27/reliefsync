import { useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const sample = {
  climate: [
    { month: "2025-05", rainfall: 145 },
    { month: "2025-06", rainfall: 312 },
    { month: "2025-07", rainfall: 284 },
    { month: "2025-08", rainfall: 214 },
  ],
  population: [
    { village: "Lakshmipur", residents: 1320, households: 280 },
    { village: "Joypur", residents: 910, households: 205 },
  ],
};

export default function CommunityIntelligence({ data }) {
  const [example, show] = useState(false);
  const source = example ? sample : data;
  const climate = (source.climate || []).filter(
    (row) => row.month && Number.isFinite(row.rainfall),
  );
  const population = (source.population || []).filter(
    (row) =>
      row.village &&
      Number.isSafeInteger(row.residents) &&
      Number.isSafeInteger(row.households),
  );
  return (
    <section>
      <div className="sectionhead">
        <h2>Climate and population</h2>
        <button
          className="quiet"
          aria-pressed={example}
          onClick={() => show(!example)}
        >
          {example ? "Return to workspace data" : "View synthetic example"}
        </button>
      </div>
      {example && (
        <p className="note">Synthetic planning example · May–August 2025</p>
      )}
      <h3>Historical monthly rainfall</h3>
      {climate.length ? (
        <>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={climate}>
              <XAxis dataKey="month" />
              <YAxis unit=" mm" />
              <Tooltip />
              <Line
                type="linear"
                dataKey="rainfall"
                name="Rainfall"
                unit=" mm"
                stroke="#17624f"
              />
            </LineChart>
          </ResponsiveContainer>
          <details>
            <summary>Monthly rainfall values</summary>
            {climate.map((r) => (
              <p key={r.month}>
                {r.month} · {r.rainfall} mm
              </p>
            ))}
          </details>
        </>
      ) : (
        <p>Historical rainfall observations unavailable.</p>
      )}
      <h3>Population by village</h3>
      {population.length ? (
        <div className="scroll">
          <table aria-label="Population by village">
            <thead>
              <tr>
                <th>Village</th>
                <th>Residents</th>
                <th>Households</th>
              </tr>
            </thead>
            <tbody>
              {population.map((r) => (
                <tr key={r.village}>
                  <td>{r.village}</td>
                  <td>{r.residents.toLocaleString()}</td>
                  <td>{r.households.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p>Village population estimates unavailable.</p>
      )}
    </section>
  );
}
