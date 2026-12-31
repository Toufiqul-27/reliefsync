import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { deploymentDataset } from "./data/deploymentDataset.js";
import {
  createWorkspaceSnapshot,
  loadDeploymentAssets,
} from "./services/integrationService.js";
import { initial } from "./data.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const assetFile = asset => path.join(root, "public", asset.path.slice(1));

function response(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  };
}

test("deployment loader preserves independent asset loading and error states", async () => {
  const assets = await loadDeploymentAssets({
    fetchImpl: async url => {
      const key = Object.keys(deploymentDataset.assets).find(
        name => deploymentDataset.assets[name].path === url,
      );
      if (key === "boundaries") return response({}, 503);
      return response(
        JSON.parse(fs.readFileSync(assetFile(deploymentDataset.assets[key]), "utf8")),
      );
    },
  });
  assert.equal(assets.roads.status, "ready");
  assert.equal(assets.population.status, "ready");
  assert.equal(assets.boundaries.status, "unavailable");
  assert.match(assets.boundaries.reason, /HTTP 503/);
});

test("workspace snapshot uses adapter distribution and reports missing routes explicitly", async () => {
  const assets = await loadDeploymentAssets({
    fetchImpl: async url => {
      const key = Object.keys(deploymentDataset.assets).find(
        name => deploymentDataset.assets[name].path === url,
      );
      return response(
        JSON.parse(fs.readFileSync(assetFile(deploymentDataset.assets[key]), "utf8")),
      );
    },
  });
  const snapshot = createWorkspaceSnapshot(initial, assets);
  assert.equal(snapshot.distribution.status, "ready");
  assert.deepEqual(
    snapshot.distribution.data,
    (await import("./engine.js")).planDistribution(initial),
  );
  assert.equal(snapshot.routing.status, "unavailable");
  assert.match(snapshot.routing.reason, /route request/i);
  assert.equal(snapshot.sources[0].name, "OpenStreetMap");
});
