import fs from "node:fs"; import { performance } from "node:perf_hooks";
import { buildRoadGraph } from "../src/core/graphBuilder.js";
import { alternativeRoutes, calculateRoute } from "../src/core/routingEngine.js";
import { roadsFromOverpassDocument } from "../src/core/processedDatasetAdapter.js";

const input = process.env.RELIEFSYNC_ROADS || "public/data/processed/osm/roads-pilot.json";
const data = JSON.parse(fs.readFileSync(input, "utf8"));
const roads = roadsFromOverpassDocument(data);
const start = performance.now();
const graph = buildRoadGraph(roads);
const buildMs = performance.now() - start;
const request = {
  origin: [24.8997171, 91.854589],
  destination: [24.905524, 91.8530603],
  maxSnapDistanceKm: 0.01,
};
const routes = {};
for (const algorithm of ["dijkstra", "astar"]) {
  const t = performance.now();
  routes[algorithm] = calculateRoute(graph, { ...request, algorithm });
  routes[algorithm].executionMs = +(performance.now() - t).toFixed(3);
}
if (routes.dijkstra.status !== "ok" || routes.astar.status !== "ok") {
  throw new Error("The packaged pilot no longer contains the documented route sample.");
}
if (Math.abs(routes.dijkstra.totalDistanceKm - routes.astar.totalDistanceKm) > 1e-9) {
  throw new Error("Dijkstra and A* returned different route distances.");
}

const blockedWay = "586966403";
const blocked = calculateRoute(graph, { ...request, algorithm: "dijkstra", blockedSegments: [blockedWay] });
if (blocked.status !== "ok" || blocked.edgeIds.some(id => id.split(":")[0] === blockedWay)) {
  throw new Error("The documented blockage scenario did not find an avoiding route.");
}
const alternatives = alternativeRoutes(graph, { ...request, algorithm: "dijkstra" }, 3);
const noRoute = calculateRoute(graph, {
  ...request,
  algorithm: "dijkstra",
  blockedSegments: [...graph.edges.keys()],
});
if (noRoute.status !== "unreachable") throw new Error("Expected an explicit no-route result after all edges are blocked.");

console.log(JSON.stringify({
  input,
  source: data.metadata,
  roadCount: roads.length,
  ...graph.stats,
  graphConstructionMs: +buildMs.toFixed(3),
  graphFileBytes: fs.statSync(input).size,
  sample: {
    ...request,
    snappedOrigin: routes.dijkstra.snappedOrigin,
    snappedDestination: routes.dijkstra.snappedDestination,
    dijkstra: { status: routes.dijkstra.status, distanceKm: routes.dijkstra.totalDistanceKm, edgeCount: routes.dijkstra.edgeIds.length, executionMs: routes.dijkstra.executionMs },
    astar: { status: routes.astar.status, distanceKm: routes.astar.totalDistanceKm, edgeCount: routes.astar.edgeIds.length, executionMs: routes.astar.executionMs },
    simulatedBlockedWay: { wayId: blockedWay, status: blocked.status, distanceKm: blocked.totalDistanceKm, avoidsBlockedWay: !blocked.edgeIds.some(id => id.split(":")[0] === blockedWay) },
    alternatives: alternatives.map(route => ({ status: route.status, distanceKm: route.totalDistanceKm })),
    fullyBlocked: { status: noRoute.status, reason: noRoute.reason },
  },
}, null, 2));
