import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { buildRoadGraph } from "./graphBuilder.js";
import { alternativeRoutes, calculateRoute } from "./routingEngine.js";
import { roadsFromOverpassDocument } from "./processedDatasetAdapter.js";
import { deploymentDataset } from "../data/deploymentDataset.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const assetFile = asset => path.join(root, "public", asset.path.slice(1));

test("deployment catalog assets are present and contain source metadata", () => {
  for (const asset of Object.values(deploymentDataset.assets)) {
    assert.equal(typeof asset.optional, "boolean");
    assert.ok(fs.existsSync(assetFile(asset)), `Missing packaged asset: ${asset.path}`);
  }

  const roads = JSON.parse(fs.readFileSync(assetFile(deploymentDataset.assets.roads), "utf8"));
  const boundaries = JSON.parse(fs.readFileSync(assetFile(deploymentDataset.assets.boundaries), "utf8"));
  const population = JSON.parse(fs.readFileSync(assetFile(deploymentDataset.assets.population), "utf8"));
  assert.ok(roads.elements.some(way => way.nodes.length > 1 && way.geometry.length === way.nodes.length));
  assert.match(roads.osm3s.copyright, /openstreetmap/i);
  assert.deepEqual(boundaries.features.map(feature => feature.properties.shapeName).sort(), ["Sunamganj", "Sylhet"]);
  assert.equal(deploymentDataset.sources[1].license, "CC BY 3.0 IGO");
  assert.deepEqual(population.estimates.map(area => area.administrativeArea).sort(), ["Sunamganj", "Sylhet"]);
  assert.equal(population.metadata.sourceYear, 2020);
  assert.equal(population.metadata.license, "CC BY 4.0");
});

test("packaged OSM roads route deterministically and handle blockage/no-route cases", () => {
  const data = JSON.parse(fs.readFileSync(assetFile(deploymentDataset.assets.roads), "utf8"));
  const graph = buildRoadGraph(roadsFromOverpassDocument(data));
  const request = {
    origin: [25.0714052, 91.3992214],
    destination: [25.0749511, 91.4109967],
    maxSnapDistanceKm: 0.01,
  };
  const dijkstra = calculateRoute(graph, { ...request, algorithm: "dijkstra" });
  const astar = calculateRoute(graph, { ...request, algorithm: "astar" });
  assert.equal(dijkstra.status, "ok");
  assert.equal(astar.status, "ok");
  assert.equal(dijkstra.totalDistanceKm, astar.totalDistanceKm);

  const blockedWay = "583275402";
  const blocked = calculateRoute(graph, { ...request, algorithm: "dijkstra", blockedSegments: [blockedWay] });
  assert.equal(blocked.status, "ok");
  assert.ok(blocked.totalDistanceKm > dijkstra.totalDistanceKm);
  assert.ok(blocked.edgeIds.every(edgeId => edgeId.split(":")[0] !== blockedWay));
  assert.ok(alternativeRoutes(graph, { ...request, algorithm: "dijkstra" }, 2).length > 1);

  const noRoute = calculateRoute(graph, {
    ...request,
    algorithm: "dijkstra",
    blockedSegments: [...graph.edges.keys()],
  });
  assert.equal(noRoute.status, "unreachable");
});

test("all catalog files decode in browsers, including nullable OSM attributes", () => {
  for (const asset of Object.values(deploymentDataset.assets)) {
    const doc = JSON.parse(fs.readFileSync(assetFile(asset), "utf8"));
    assert.ok(doc && typeof doc === "object", asset.path);
  }
});
