import { haversineKm } from "./spatialIndex.js";
import { directionsFor } from "./routeRestrictions.js";

export function buildRoadGraph(roads, { speedKph = 25 } = {}) {
  const nodes = new Map(); const edges = new Map(); const adjacency = new Map();
  const addNode = (id, position) => { if (!nodes.has(String(id))) { nodes.set(String(id), { id: String(id), position }); adjacency.set(String(id), []); } };
  const addEdge = (from, to, way, geometry, reverse) => { const id = `${way.id}:${from}:${to}`; const distanceKm = geometry.reduce((sum, p, i) => i ? sum + haversineKm(geometry[i - 1], p) : 0, 0); const edge = { id, wayId: String(way.id), from: String(from), to: String(to), distanceKm, durationMinutes: distanceKm / speedKph * 60, geometry, tags: way.tags || {}, reverse }; edges.set(id, edge); adjacency.get(String(from)).push(edge); };
  for (const way of roads) { if (!way?.nodes?.length || !way.geometry?.length) continue; const positions = way.geometry.map(p => [Number(p.lat), Number(p.lon)]); for (let i = 0; i < way.nodes.length; i++) addNode(way.nodes[i], positions[i]); for (const direction of directionsFor(way.tags)) { const ids = direction === 1 ? way.nodes : [...way.nodes].reverse(); const geom = direction === 1 ? positions : [...positions].reverse(); for (let i = 1; i < ids.length; i++) addEdge(ids[i - 1], ids[i], way, [geom[i - 1], geom[i]], direction === -1); } }
  const components = []; const seen = new Set(); for (const id of nodes.keys()) { if (seen.has(id)) continue; const component = []; const stack = [id]; seen.add(id); while (stack.length) { const current = stack.pop(); component.push(current); for (const edge of adjacency.get(current)) if (!seen.has(edge.to)) { seen.add(edge.to); stack.push(edge.to); } } components.push(component); }
  return { nodes, edges, adjacency, components, stats: { roadCount: roads.length, nodeCount: nodes.size, edgeCount: edges.size, componentCount: components.length } };
}
