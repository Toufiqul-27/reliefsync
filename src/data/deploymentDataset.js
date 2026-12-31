// Tracked, deployment-safe catalog. Large geometries remain optional runtime assets.
export const deploymentDataset = {
  schemaVersion: "1.0.0", region: "Sylhet Division, Bangladesh",
  assets: { roads: { path: "/data/processed/osm/roads-pilot.json", kind: "real geographic data", optional: true }, boundaries: { path: "/data/processed/boundaries/adm2-pilot.geojson", kind: "real geographic data", optional: true }, population: { path: "/data/processed/population/adm3-1km-estimates.json", kind: "estimated population", optional: true } },
  sources: [
    { name: "OpenStreetMap", url: "https://www.openstreetmap.org/copyright", attribution: "\u00a9 OpenStreetMap contributors", dataType: "real geographic data" },
    { name: "geoBoundaries", url: "https://www.geoboundaries.org/", attribution: "geoBoundaries administrative boundaries", dataType: "real geographic data" },
    { name: "WorldPop", url: "https://www.worldpop.org/", attribution: "WorldPop population estimates", dataType: "estimated population" },
    { name: "Open-Meteo", url: "https://open-meteo.com/en/docs", attribution: "Open-Meteo forecast API", dataType: "modelled forecast" },
  ],
};
