import { useEffect, useMemo, useState } from "react";
import { deploymentDataset } from "../data/deploymentDataset.js";
import {
  createWorkspaceSnapshot,
  loadDeploymentAssets,
} from "./integrationService.js";

function initialAssets(status, reason = null) {
  return Object.fromEntries(
    Object.keys(deploymentDataset.assets).map((key) => [
      key,
      { status, data: null, reason },
    ]),
  );
}

export function useWorkspaceIntegration(data) {
  const [assets, setAssets] = useState(() => initialAssets("loading"));

  useEffect(() => {
    const controller = new AbortController();
    loadDeploymentAssets({ signal: controller.signal }).then((result) => {
      if (!controller.signal.aborted) setAssets(result);
    });
    return () => controller.abort();
  }, []);

  const snapshot = useMemo(
    () => createWorkspaceSnapshot(data, assets),
    [data, assets],
  );
  return { assets, snapshot };
}
