# Routing benchmark report

Measured with `node scripts/benchmark-routing.mjs` on the generated pilot Overpass road file:

- Road count: 2,764
- Node count: 35,926
- Directed edge count: 73,032
- Connected components: 81
- Graph file size: 4,971,688 bytes
- Graph construction: 208.444 ms
- Dijkstra: 8.678 ms, 1.5671045076001806 km
- A*: 8.802 ms, 1.5671045076001806 km

The benchmark uses a representative first-way endpoint pair. It demonstrates equal distance for Dijkstra and A*; it is not a safety or travel-time validation. JavaScript heap usage was not measured because no profiler was enabled.
