import { buildRoadGraph } from "./graphBuilder.js";
import { calculateRoute, alternativeRoutes, simulateRoutes } from "./routingEngine.js";
import { screenFloodRisk } from "./riskEngine.js";
import { allocateResources } from "./optimizationEngine.js";
import { planDistribution } from "../engine.js";

const unavailable = (reason) => ({ status: "unavailable", data: null, reason });

/**
 * Stable backend-to-UI envelope. All values are explicitly typed so callers can
 * distinguish observations, estimates, forecasts and synthetic scenarios.
 */
export function createIntegrationSnapshot(input = {}) {
  const roads = Array.isArray(input.roads) ? input.roads : [];
  const graph = input.routeRequest && roads.length ? buildRoadGraph(roads, input.routing) : null;
  const routeRequest = input.routeRequest;
  const routing = graph && routeRequest
    ? { status: "ready", data: { primary: calculateRoute(graph, routeRequest), alternatives: alternativeRoutes(graph, routeRequest, input.alternativeCount ?? 2), scenarios: simulateRoutes(graph, routeRequest, input.routeScenarios ?? []) } }
    : unavailable("Road dataset or route request is missing");
  const risk = input.riskInput ? { status: "ready", data: screenFloodRisk(input.riskInput, input.riskOptions) } : unavailable("Risk inputs are missing");
  const allocation = input.allocationInput ? { status: "ready", data: allocateResources(input.allocationInput, input.strategy) } : unavailable("Inventory and needs are missing");
  const distribution = input.distributionInput ? { status: "ready", data: planDistribution(input.distributionInput) } : unavailable("Distribution inputs are missing");
  return {
    schemaVersion: "1.0.0",
    generatedAt: input.generatedAt || new Date().toISOString(),
    dataQuality: input.dataQuality || "partial",
    disclosures: { geographic: "real sourced GIS when supplied", population: "estimated; indicator only", forecast: "modelled; not an official warning", scenarios: "synthetic planning scenario" },
    routing, risk, allocation, distribution,
    resources: input.resources ?? [],
    organizations: input.organizations ?? [],
    villages: input.villages ?? [],
    sources: input.sources ?? [],
  };
}

export { unavailable };
