export const deploymentDataset = {
  schemaVersion: "1.0.0", region: "Sylhet Division, Bangladesh",
  assets: {
    roads: { path: "/data/processed/osm/roads-pilot.json", kind: "real geographic data", optional: false },
    boundaries: { path: "/data/processed/boundaries/adm2-pilot.geojson", kind: "real geographic data", optional: false },
    population: { path: "/data/processed/population/adm2-worldpop-2020.json", kind: "estimated population", optional: false },
    locations: { path: "/data/processed/osm/locations-pilot.json", kind: "real geographic data", optional: true }, hospitals: { path: "/data/processed/osm/hospitals-pilot.json", kind: "real geographic data", optional: true }, rivers: { path: "/data/processed/osm/rivers-pilot.json", kind: "real geographic data", optional: true }, shelters: { path: "/data/processed/osm/shelters-pilot.json", kind: "real geographic data", optional: true }, climate: { path: "/data/processed/climate/historical.json", kind: "modelled historical climate", optional: true }, nationalLocations: { path: "/data/processed/geofabrik/bangladesh-location-index.json", kind: "real geographic data", optional: true }, pilotFacilities: { path: "/data/processed/geofabrik/pilot-facilities.json", kind: "real geographic data", optional: true }, pilotWaterways: { path: "/data/processed/geofabrik/pilot-waterways.json", kind: "real geographic data", optional: true }, pilotTransport: { path: "/data/processed/geofabrik/pilot-transport.json", kind: "real geographic data", optional: true }
  },
  sources: [
    { name: "OpenStreetMap", url: "https://www.openstreetmap.org/copyright", attribution: "\u00a9 OpenStreetMap contributors", license: "ODbL 1.0", dataType: "real geographic data", scope: "Sunamganj pilot routing, Bangladesh location index" },
    { name: "geoBoundaries", url: "https://www.geoboundaries.org/", attribution: "geoBoundaries (BBS/OCHA ROAP), Bangladesh ADM2 2020", license: "CC BY 3.0 IGO", dataType: "real geographic data", scope: "Sylhet and Sunamganj ADM2" },
    { name: "WorldPop", url: "https://www.worldpop.org/", attribution: "WorldPop, University of Southampton; DOI: 10.5258/SOTON/WP00645", license: "CC BY 4.0", dataType: "estimated population", scope: "2020 modeled estimates for Sylhet and Sunamganj ADM2" },
    { name: "Open-Meteo", url: "https://open-meteo.com/en/docs", attribution: "Open-Meteo forecast API", dataType: "modelled forecast" },
  ],
};
