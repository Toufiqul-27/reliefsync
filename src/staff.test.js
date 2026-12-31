import test from "node:test";
import assert from "node:assert/strict";
import {
  staffRoute,
  roles,
  permitted,
  navigation,
  actionsFor,
  stale,
} from "./staff/access.js";
import { staffClient } from "./staff/api.js";
import { filterRows, modules, field } from "./staff/modules.js";
import { fixture, previewIdentity } from "./staff/fixtures.js";

const route = staffRoute("#/moderator/verifications");
const session = {
  id: "reviewer",
  role: "Moderator",
  csrfToken: "test",
  permissions: [route.permission, "moderator.verifications.write"],
};
const row = { id: "V-1", status: "Under Review", version: 2 };
const response = (data, status = 200) => Response.json(data, { status });

test("staff navigation requires both allowed role and explicit server grants", () => {
  assert.deepEqual(
    navigation(session, "moderator").map((x) => x.module),
    ["verifications"],
  );
  for (const role of roles.slice(2))
    assert.deepEqual(navigation({ ...session, role }, "moderator"), []);
  assert.deepEqual(navigation(null, "admin"), []);
  assert.equal(permitted(session, staffRoute("#admin/users")), false);
  assert.equal(permitted(session, staffRoute("#moderator/unknown")), false);
  assert.equal(staffRoute("#preview/admin"), null);
  assert.equal(staffRoute("#preview/admin", true).preview, true);
  assert.equal(staffRoute("#disaster-map"), null);
});
test("verification transitions are explicit and terminal decisions are read-only", () => {
  assert.deepEqual(actionsFor(route, row, session), [
    "More Information Required",
    "Verified",
    "Rejected",
    "Escalated",
  ]);
  for (const status of [
    "Pending",
    "More Information Required",
    "Escalated",
    "Verified",
    "Rejected",
    "Unknown",
  ])
    assert.ok(
      !actionsFor(route, { ...row, status }, session).includes("Verified"),
    );
  assert.deepEqual(
    actionsFor(route, row, { ...session, permissions: [route.permission] }),
    [],
  );
});
test("self role and account actions are hidden and audit logs are read-only", () => {
  const admin = previewIdentity("admin");
  assert.deepEqual(
    actionsFor(staffRoute("#admin/users"), { id: admin.id }, admin),
    [],
  );
  assert.deepEqual(actionsFor(staffRoute("#admin/audit-logs"), row, admin), []);
});
test("empty and filtered queues preserve zero values, stale or missing timestamps disable writes", () => {
  assert.deepEqual(filterRows([], modules.users, "", {}), []);
  const snapshot = fixture(staffRoute("#preview/admin/users", true));
  assert.equal(
    filterRows(snapshot.rows, modules.users, "nadia", { Status: "Active" })
      .length,
    1,
  );
  assert.equal(field({ Available: 0 }, "Available"), "0");
  assert.equal(stale({}), true);
  assert.equal(
    stale({ validUntil: "2026-01-01" }, Date.parse("2026-01-01")),
    true,
  );
  assert.equal(stale(snapshot), false);
});
test("gateway errors retain actionable HTTP status and omit server payloads", async () => {
  for (const status of [401, 403, 404, 409, 500]) {
    const client = staffClient(async () =>
      response({ message: "private server detail" }, status),
    );
    await assert.rejects(
      client.read(route),
      (err) => err.status === status && !err.message.includes("private"),
    );
  }
  await assert.rejects(
    staffClient(async () => new Response("<html>")).session(),
    { status: 404 },
  );
});
test("gateway requires a confirmed receipt and sends reason, version and replay protection", async () => {
  let options;
  const client = staffClient(async (path, init) => {
    assert.equal(path, "/api/staff/moderator/verifications/V-1/actions");
    options = init;
    return response({ id: row.id, committed: true, auditId: "A-1" });
  });
  await client.act(
    route,
    row,
    "Verified",
    "",
    " reviewed ",
    session,
    "attempt-1",
  );
  assert.equal(options.headers["Idempotency-Key"], "attempt-1");
  assert.equal(options.headers["X-CSRF-Token"], "test");
  assert.deepEqual(JSON.parse(options.body), {
    action: "Verified",
    value: "",
    reason: "reviewed",
    version: 2,
  });
  await assert.rejects(
    staffClient(async () => response({})).act(
      route,
      row,
      "Verified",
      "",
      "reason",
      session,
      "1",
    ),
    { status: 502 },
  );
});
test("preview, invalid transitions, missing reasons and missing privileges never submit", async () => {
  const client = staffClient(() => assert.fail("unexpected request"));
  for (const args of [
    [{ ...route, preview: true }, row, "Verified", "", "ok", session],
    [route, { ...row, status: "Pending" }, "Verified", "", "ok", session],
    [route, row, "Verified", "", " ", session],
    [route, row, "Verified", "", "ok", { ...session, permissions: [] }],
  ])
    await assert.rejects(client.act(...args), { status: 403 });
});

test("both panels expose all shared review queues and read-only mission monitoring", () => {
  for (const area of ["moderator", "admin"]) {
    const actor = previewIdentity(area);
    const links = navigation(actor, area).map((link) => link.module);
    for (const key of ["verifications", "reports", "disputes", "missions"]) {
      assert.ok(links.includes(key));
    }
    const view = (key) => staffRoute("#" + area + "/" + key);
    const submissions = fixture(view("verifications")).rows;
    for (const category of [
      "NGO registration",
      "Volunteer organization",
      "Individual volunteer",
      "Relief demand",
      "Road blockage",
    ]) {
      const submission = submissions.find((item) => item.Category === category);
      assert.ok(actionsFor(view("verifications"), submission, actor).length);
    }
    for (const flag of [
      "Duplicate relief request",
      "Suspicious submission",
      "Potential abuse",
    ]) {
      const report = fixture(view("reports")).rows.find(
        (item) => item["Review suggestion"] === flag,
      );
      assert.ok(
        actionsFor(view("reports"), report, actor).includes(
          "Start investigation",
        ),
      );
    }
    assert.ok(
      actionsFor(view("disputes"), { status: "Open" }, actor).includes(
        "Resolve",
      ),
    );
    assert.deepEqual(
      actionsFor(view("disputes"), { status: "Escalated" }, actor),
      area === "admin" ? ["Resolve"] : [],
    );
    assert.deepEqual(actionsFor(view("missions"), row, actor), []);
  }
});

test("moderators cannot open administrative controls even with stray admin grants", () => {
  const admin = previewIdentity("admin");
  const moderator = { ...admin, role: "Moderator" };
  for (const key of [
    "organizations",
    "users",
    "settings",
    "system-health",
    "audit-logs",
    "disasters",
  ]) {
    const page = staffRoute("#admin/" + key);
    assert.equal(permitted(admin, page), true);
    assert.equal(permitted(moderator, page), false);
    assert.equal(staffRoute("#moderator/" + key).title, null);
    assert.deepEqual(actionsFor(page, row, moderator), []);
  }
  const users = staffRoute("#admin/users");
  const account = fixture(users).rows.find((item) => item.Role === "Moderator");
  assert.deepEqual(actionsFor(users, account, admin), [
    "Assign role",
    "Suspend",
  ]);
  const settings = staffRoute("#admin/settings");
  for (const name of ["Optimization policy", "Emergency response mode"]) {
    const setting = fixture(settings).rows.find(
      (item) => item.Setting === name,
    );
    assert.ok(setting);
    assert.deepEqual(actionsFor(settings, setting, admin), ["Change value"]);
  }
});
