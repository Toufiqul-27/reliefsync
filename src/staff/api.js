import { actionsFor, roles } from "./access.js";
const messages = {
  401: "Sign in through your organization to continue.",
  403: "Your account does not have access to this operation.",
  404: "This staff service or record is unavailable.",
  409: "The record changed or a policy blocked the action. Refresh before continuing.",
};

export class StaffError extends Error {
  constructor(status, message) {
    super(
      message ||
        messages[status] ||
        "The staff service could not complete the request.",
    );
    this.status = status;
  }
}

// The same-origin gateway authenticates using its HttpOnly session cookie.
export function staffClient(fetcher = globalThis.fetch) {
  async function request(path, options = {}) {
    let response;
    try {
      response = await fetcher("/api/staff/" + path, {
        credentials: "same-origin",
        mode: "same-origin",
        redirect: "error",
        cache: "no-store",
        ...options,
        headers: { Accept: "application/json", ...options.headers },
      });
    } catch (error) {
      if (error.name === "AbortError") throw error;
      throw new StaffError(503);
    }
    if (!response.ok) throw new StaffError(response.status);
    if (!response.headers.get("content-type")?.includes("application/json"))
      throw new StaffError(404);
    try {
      return await response.json();
    } catch {
      throw new StaffError(502);
    }
  }
  return {
    async session(signal) {
      const data = await request("session", { signal });
      if (!data?.id || !Array.isArray(data.permissions))
        throw new StaffError(403);
      return data;
    },
    async read(route, signal) {
      const data = await request(
        route.area + "/" + (route.module || "overview"),
        { signal },
      );
      if (!Array.isArray(data?.rows) || data.rows.some((row) => !row?.id))
        throw new StaffError(502);
      return data;
    },
    async evidence(route, row, signal) {
      if (route.preview || !row.hasReviewImage) throw new StaffError(404);
      const path = [route.area, route.module, row.id, "review-image"]
        .map(encodeURIComponent)
        .join("/");
      const response = await fetcher("/api/staff/" + path, {
        credentials: "same-origin",
        mode: "same-origin",
        redirect: "error",
        cache: "no-store",
        signal,
        headers: { Accept: "image/png, image/jpeg" },
      });
      if (!response.ok) throw new StaffError(response.status);
      const blob = await response.blob();
      if (
        !["image/png", "image/jpeg"].includes(blob.type) ||
        blob.size > 5 * 1024 * 1024
      )
        throw new StaffError(502);
      return blob;
    },
    async act(route, row, action, value, reason, session, requestId) {
      if (
        route.preview ||
        !session?.csrfToken ||
        row.version == null ||
        !reason.trim()
      )
        throw new StaffError(403);
      if (!actionsFor(route, row, session).includes(action))
        throw new StaffError(403);
      if (
        action === "Assign role" &&
        (!roles.includes(value) || value === row.Role)
      )
        throw new StaffError(409);
      const data = await request(
        route.area +
          "/" +
          route.module +
          "/" +
          encodeURIComponent(row.id) +
          "/actions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": session.csrfToken,
            "Idempotency-Key": requestId,
          },
          body: JSON.stringify({
            action,
            value,
            reason: reason.trim(),
            version: row.version,
          }),
        },
      );
      if (data?.committed !== true || data.id !== row.id || !data.auditId)
        throw new StaffError(
          502,
          "Confirmation unavailable. Refresh the record before retrying.",
        );
      return data;
    },
  };
}
