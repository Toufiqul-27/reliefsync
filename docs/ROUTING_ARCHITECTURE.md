# Routing architecture

`graphBuilder.js` converts processed Overpass ways into a directed graph keyed by actual OSM node IDs. Edges use Haversine distance and configurable average speed. `routeRestrictions.js` handles `oneway=yes`, `oneway=-1`, and broad access restrictions. Roads are not connected merely because their lines cross: only shared OSM node IDs connect them.

`routingEngine.js` provides Dijkstra, A*, nearest-node snapping, blocked segment simulation, and alternative route generation. A* uses straight-line Haversine distance as an admissible lower-bound heuristic for distance routing. Results are planning estimates, not verified flood-safe navigation.

Route requests use `{ origin: [latitude, longitude], destination: [latitude, longitude], algorithm?, maxSnapDistanceKm?, blockedSegments?, edgeCost? }`. Responses use `status: "ok"|"unreachable"|"same-node"`, WGS84 GeoJSON `[longitude, latitude]` coordinates, distance, estimated duration, edge IDs, provenance, assumptions, and limitations. Blockage IDs may be edge IDs or OSM way IDs. Simulation creates per-request blocked sets and never mutates the graph.

Unsupported: turn restrictions, detailed vehicle profiles, bridge/ford semantics, live road conditions, flood depth, and boat routing. If no road route exists, the engine reports `unreachable`; it does not invent a boat route.
