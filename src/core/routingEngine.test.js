import test from "node:test"; import assert from "node:assert/strict";
import { buildRoadGraph } from "./graphBuilder.js"; import { calculateRoute, alternativeRoutes, simulateRoutes } from "./routingEngine.js";
const roads = [
  { id: 1, nodes: ["a", "b", "c"], geometry: [{ lat: 0, lon: 0 }, { lat: 0, lon: .01 }, { lat: 0, lon: .02 }], tags: {} },
  { id: 2, nodes: ["a", "d", "c"], geometry: [{ lat: 0, lon: 0 }, { lat: .01, lon: .01 }, { lat: 0, lon: .02 }], tags: { oneway: "yes" } },
  { id: 3, nodes: ["c", "e"], geometry: [{ lat: 0, lon: .02 }, { lat: .01, lon: .02 }], tags: { oneway: "-1" } },
  { id: 4, nodes: ["x", "y"], geometry: [{ lat: 1, lon: 1 }, { lat: 1, lon: 1.01 }], tags: {} },
];
const graph = buildRoadGraph(roads);
test("builds shared-node directed graph and components", () => { assert.equal(graph.stats.roadCount, 4); assert.ok(graph.stats.nodeCount >= 6); assert.equal(graph.stats.componentCount, 3); });
test("Dijkstra and A* return the same optimum", () => { const a = calculateRoute(graph, { origin: [0, 0], destination: [0, .02], algorithm: "dijkstra" }); const b = calculateRoute(graph, { origin: [0, 0], destination: [0, .02], algorithm: "astar" }); assert.equal(a.status, "ok"); assert.equal(a.totalDistanceKm, b.totalDistanceKm); });
test("one-way and reverse restrictions are respected", () => { assert.equal(calculateRoute(graph, { origin: [0, .02], destination: [0, 0] }).status, "ok"); assert.equal(calculateRoute(graph, { origin: [0, .02], destination: [.01, .02] }).status, "unreachable"); });
test("blocked roads, alternatives and isolated simulation", () => { const base = calculateRoute(graph, { origin: [0, 0], destination: [0, .02] }); const blocked = calculateRoute(graph, { origin: [0, 0], destination: [0, .02], blockedSegments: [base.edgeIds[0]] }); assert.equal(blocked.status, "ok"); assert.notDeepEqual(blocked.edgeIds, base.edgeIds); assert.ok(alternativeRoutes(graph, { origin: [0, 0], destination: [0, .02] }, 2).length >= 1); const sim = simulateRoutes(graph, { origin: [0, 0], destination: [0, .02] }, [{ blockedSegments: [base.edgeIds[0]] }]); assert.equal(sim.length, 1); assert.deepEqual(calculateRoute(graph, { origin: [0, 0], destination: [0, .02] }).edgeIds, base.edgeIds); });
test("invalid and excessively distant coordinates fail safely", () => { assert.throws(() => calculateRoute(graph, { origin: [100, 0], destination: [0, 0] })); assert.equal(calculateRoute(graph, { origin: [2, 2], destination: [0, 0], maxSnapDistanceKm: .1 }).status, "unreachable"); });
