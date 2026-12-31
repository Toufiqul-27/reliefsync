// Tracked, deployment-safe catalog for the packaged Sylhet pilot assets.
export const deploymentDataset = {
  schemaVersion: "1.0.0",
  region: "Sylhet Division, Bangladesh",
  assets: {
    roads: { path: "/data/processed/osm/roads-pilot.json", kind: "real geographic data", optional: false },
    boundaries: { path: "/data/processed/boundaries/adm2-pilot.geojson", kind: "real geographic data", optional: false },
    population: { path: "/data/processed/population/adm2-worldpop-2020.json", kind: "estimated population", optional: false },
  },
  sources: [
    { name: "OpenStreetMap", url: "https://www.openstreetmap.org/copyright", attribution: "© OpenStreetMap contributors", license: "ODbL 1.0", dataType: "real geographic data", scope: "Sylhet city pilot road extract" },
    { name: "geoBoundaries", url: "https://www.geoboundaries.org/", attribution: "geoBoundaries (BBS/OCHA ROAP), Bangladesh ADM2 2020", license: "CC BY 3.0 IGO", dataType: "real geographic data", scope: "Sylhet and Sunamganj ADM2" },
    { name: "WorldPop", url: "https://www.worldpop.org/", attribution: "WorldPop, University of Southampton; DOI: 10.5258/SOTON/WP00645", license: "CC BY 4.0", dataType: "estimated population", scope: "2020 modeled estimates for Sylhet and Sunamganj ADM2" },
    { name: "Open-Meteo", url: "https://open-meteo.com/en/docs", attribution: "Open-Meteo forecast API", dataType: "modelled forecast" },
  ],
};
