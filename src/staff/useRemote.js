import { useEffect, useState } from "react";
import { staffClient } from "./api.js";

export const client = staffClient();

export function useRemote(load, revision = 0) {
  const [state, setState] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ load, revision, data });
      },
      (error) => {
        if (!controller.signal.aborted) setState({ load, revision, error });
      },
    );
    return () => controller.abort();
  }, [load, revision]);
  return state?.load === load && state.revision === revision ? state : {};
}
