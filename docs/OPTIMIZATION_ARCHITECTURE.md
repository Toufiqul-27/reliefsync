# Optimization and simulation

`optimizationEngine.js` exposes four named allocation strategies and returns allocation provenance, remaining stock, and an explanation that population indicators are not demand. `simulateAllocation` clones inventory and needs per scenario, so shortage, demand, and strategy what-if runs do not mutate input data. Resource categories remain keyed independently.

The current advanced engine is a deterministic core contract. Existing application-specific transport reservation logic remains in `src/engine.js`; integration should pass verified demand and transport availability explicitly rather than silently deriving demand from population.
