# ReliefSync staff frontend contract

## Prototype status and security boundary

The staff screens are an unintegrated frontend prototype retained for manual review. They are intentionally not mounted in the judge-facing application or its primary navigation. This document describes a possible future backend contract; it does not mean those endpoints or security controls exist.

Development fixtures and `previewIdentity` fabricate sample records, roles, and permissions entirely in the browser. They are demonstration-only UI data, not authentication, authorization, access control, or evidence of production security. Preview mutations are disabled. The `/api/staff` gateway is not implemented by this frontend. Do not deploy the prototype as a staff system or rely on its client-side permission checks.

## Required production authentication and permissions

Supply a same-origin HTTPS gateway at `/api/staff`. The existing identity provider must establish an HttpOnly, Secure session cookie and own sign-in, sign-out and session expiry. A gateway may validate Supabase Auth sessions and load organization membership and grants from authoritative server records. Return `Cache-Control: no-store` on staff responses. Never derive authority from browser drafts, user metadata or a requested role.

| Role | Public pages | Administration | Moderation |
| --- | --- | --- | --- |
| Super Admin | Yes | Granted modules and actions | Granted modules and actions |
| Moderator | Yes | No | Granted review modules and actions |
| NGO Admin | Yes | No | No |
| Volunteer Coordinator | Yes | No | No |
| Field Reporter | Yes | No | No |
| Public User or anonymous | Yes | No | No |

The four non-staff roles can use the existing public synthetic workspace. Organization membership, assignments and record visibility belong to the server. Every read, export and mutation must independently authorize both the operation and its subjects.

`GET /api/staff/session` returns a stable opaque string ID, one exact role name from the matrix, explicit permission strings and a session-bound CSRF token for writes.

```json
{"id":"user-31","role":"Moderator","permissions":["moderator.verifications.read","moderator.verifications.write"],"csrfToken":"<session-bound token>"}
```

## Feature access by panel

| Feature | Moderator | Super Admin | Where to find it |
| --- | --- | --- | --- |
| NGO verification | Yes | Yes | Verification queue, NGO registration |
| Volunteer verification | Yes | Yes | Verification queue, individual volunteer or volunteer organization |
| Relief request verification | Yes | Yes | Verification queue, relief demand |
| Road blockage report review | Yes | Yes | Verification queue, road blockage |
| Duplicate request detection | Yes | Yes | Duplicate, fraud and abuse review, duplicate relief request suggestions |
| Fraud and abuse investigation | Yes | Yes | Duplicate, fraud and abuse review, inspect evidence and start an investigation |
| Partnership dispute resolution | Yes | Yes | Partnership disputes |
| Mission monitoring | Yes | Yes | Mission monitoring, filter by district and status |
| Organization suspension | No | Yes | Organizations, inspect an organization |
| User role management | No | Yes | Users and roles, assign role |
| Moderator management | No | Yes | Users and roles, filter by Moderator to change role or suspend or restore the account |
| Global system settings | No | Yes | System configuration |
| API health monitoring | No | Yes | System health |
| Security audit logs | No | Yes | Audit logs |
| Optimization policy configuration | No | Yes | System configuration, optimization policy |
| Emergency system controls | No | Yes | System configuration, emergency response mode; Disaster operations, issue announcement |

Both area prefixes serve the same underlying verification, report, dispute and mission records with actor-specific scope. Grant read access for all four shared modules and write access for the three review workflows to eligible staff. Mission monitoring is read-only. The gateway supplies duplicate and suspicious activity candidates. Reviewers assess evidence and record a reason. An open report accepts Start investigation, which changes its status to Investigating. Open or investigating reports accept Resolve or Escalate. Super Admin can resolve escalated reports and disputes. Moderator history contains scoped review activity; the security audit log requires an admin grant.

## Reads

`GET /api/staff/{area}/{module}` returns an authorized, size-bounded snapshot. The overview module maps to the root hash of each area. Search, filters, exports and pagination operate on the returned snapshot. The initial integration requires complete collections within the agreed size limit. Introduce server-side cursors and filtering before serving large collections.

```json
{
  "asOf":"2026-08-14T09:30:00Z",
  "validUntil":"2026-08-14T09:35:00Z",
  "rows":[{"id":"V-17","version":4,"Organization":"Example NGO","Category":"Road blockage","District":"Kurigram","Location":"Chilmari","Submitted":"2026-08-14T09:20:00Z","Priority":"High","status":"Under Review","Evidence":"Field statement received","Reviewer notes":"Awaiting confirmation"}]
}
```

Every row needs a unique string ID. Mutable rows need a revision in `version`. Both snapshot timestamps use ISO 8601 with an offset. A missing or expired validity deadline disables actions. Empty arrays are valid. Omit unavailable fields or use null. Zero is a measurement. Return display-safe strings or numbers for the named fields below. The wire key for **Status** is lowercase `status`. Other field names are case-sensitive. These projections allow the backend to keep its internal tables and relations independent of the UI.

| Area and module | Required projection and semantics |
| --- | --- |
| admin/overview | Indicator, Value, Scope, Updated. Supply organization totals, verified and pending counts, active missions and partnerships, open incidents, stock and shortages per category with units, observed API availability and recent administrative activity. |
| admin/users | Name, Role, Status, Organization. Use Active or Suspended. |
| admin/organizations | Organization, Type, Verification, Status, District, Inventory, Mission history, Partnership history. |
| admin/disasters | Disaster, Incident, District, Upazila, Status, Transport, Active mission, Shortage, Announcement, optional position and numeric shortageQuantity for marker styling. |
| admin/missions and moderator/missions | Mission, Organization, District, Status, Resources, Transport. |
| admin/partnerships | Partnership, Organization, Mission, Status, Reservations, History. |
| admin/analytics | Category, Available, Shortage, Unit, District. Preserve category units. |
| admin/system-health | Service, Status, Last sync, Freshness, Observation. Include weather, river discharge and database observations. Explicitly identify stale cache and missing results. |
| admin/audit-logs and moderator/history | Actor, Action, Target, Timestamp, Before, After, Reason. Read-only and redacted. Scope moderator history to authorized operations. |
| admin/settings | Setting, Value, Scope, Description. Cover resource categories, urgency, verification requirements, allocation policy, notification preferences and emergency settings. Validate the proposed textual value against the server-side setting type and policy. |
| moderator/overview | Indicator, Value, Scope, Updated. Supply queue counts and operational review workload. |
| admin/verifications and moderator/verifications | Use the verification example above. Cover NGO and volunteer registrations, relief demand, resource availability, road blockage, shelter and incident submissions. |
| moderator/incidents | Incident, Severity, District, Verification, Status, Duplicate indicator, Evidence, History, Resolution notes, optional position. Keep verification independent of resolution. |
| admin/reports and moderator/reports | Review suggestion, Organization, Status, Related records, Evidence, Reviewer notes. Supply candidate duplicate demands, inventory conflicts, suspicious submissions, repeated incidents and duplicate reservations. Flags require human review. |
| admin/disputes and moderator/disputes | Partnership, Organizations, Mission, Status, Mission history, Reservations, Evidence, Communication, Resolution notes. |

A position is a finite [latitude, longitude] pair approved for map display. Maps use OpenStreetMap tiles. Supply only positions approved for that basemap, or use an approved private tile service before handling sensitive field locations. Evidence and communication fields contain authorized redacted summaries. Raw identity documents, unrestricted URLs, passwords, credentials and internal payloads must be excluded at the gateway. For an authorized sanitized field photograph, return hasReviewImage=true and implement GET /api/staff/{area}/{module}/{id}/review-image. Recheck role, row scope and evidence access on every request. Return a redacted PNG or JPEG, at most 5 MiB, with no-store caching. Strip metadata and exclude sensitive identity documents before serving. The drawer displays a temporary in-memory blob URL and revokes it on close.

The read grant format is `{area}.{module}.read`, including `overview`. The gateway can set `canExport: true` on the admin audit snapshot only after checking export authorization. Export serializes the filtered, already-redacted projection to JSON.

## Administrative commands

`POST /api/staff/{area}/{module}/{id}/actions` accepts JSON with a session-bound `X-CSRF-Token` and an `Idempotency-Key`. Validate the origin and token, resolve the authenticated actor, check `{area}.{module}.write` and the specific action, enforce record scope, and check the expected revision in the same transaction. Reject blank reasons. The UI requires a reason for every action.

```json
{"action":"Verified","value":"","reason":"Reviewed the coordinator statement.","version":4}
```

| Module | Allowed actions |
| --- | --- |
| users | Assign role (value is a role), Suspend, Restore. Reject self-demotion and self-suspension. Serialize changes that could remove the final active Super Admin, including simultaneous requests. |
| organizations | Suspend, Restore. Enforce organization policy and current status. |
| disasters | Issue announcement. Value is the announcement for the selected operational record. Audit and dispatch it transactionally or through a durable outbox. |
| settings | Change value. Validate value, scope, policy and revision before applying. |
| verifications | Pending → Under Review or Escalated. Under Review → More Information Required, Verified, Rejected or Escalated. More Information Required → Under Review or Escalated. Escalated → Under Review only by the assigned, authorized reviewer. Verified and Rejected are terminal. |
| incidents, reports, disputes | Resolve or Escalate an open record. Reports also support Start investigation and subsequent resolution or escalation. Super Admin may resolve an escalated report or dispute. Persist the reason as resolution or escalation notes. Escalated disputes enter the Super Admin review process. |
| overview, missions, partnerships, analytics, system-health, audit-logs, history | Read-only in this interface. |

Persist changes and append an immutable redacted audit event atomically. Record the actor, action, target, timestamp, before/after summaries, reason and correlation ID. Bind idempotency keys to actor, target and payload and replay a prior committed receipt for an identical retry. Recheck auth before returning a replay.

Only return HTTP 200 with a receipt such as `{"committed":true,"id":"V-17","auditId":"event-70"}` after commit. The UI reloads the authoritative snapshot after confirmation. A lost response leaves the outcome unknown. Review the record and audit history before retrying. There are no delete or impersonation commands.

| Response | Presentation |
| --- | --- |
| 401 | Organization sign-in required |
| 403 | Access denied |
| 404 or a non-JSON hosting fallback | Staff service or record unavailable |
| 409 | Revision conflict, invalid transition or policy conflict. Refresh required. |
| Network or server error | Request failed, no local success |
| Missing validity deadline or expired snapshot | Stale data warning, read-only until refreshed |

## Verification and handoff

Run `npm test`, `npm run test:staff`, `npm run lint` and `npm run build`. Unit tests use mocked responses to check staff adapter behavior only; they do not verify authentication, authorization, or production API security. `npm run test:staff` now checks that the public app stays independent of the staff prototype. Set `CHROME_PATH` if Chromium or Chrome is installed outside the detected locations. No external staff accounts are needed.

The public dashboard accepts optional climate rows with month and rainfall in millimetres and population rows with village, residents and households. In the absence of observations it offers a labeled synthetic example. Live ingestion, backend sign-in, privilege enforcement, audit retention, private media delivery and transactional writes require backend integration and separate acceptance testing. No database migrations are part of this frontend change.

AI assistance: Codex implemented the staff frontend, public dashboard additions, contract and automated checks on the development branch.

## Files for review

| Files | Change |
| --- | --- |
| `src/App.jsx`, `src/App.css` | Public hash navigation; the staff prototype is intentionally not mounted in the judge-facing app |
| `src/staff/access.js`, `src/staff/modules.js` | Role checks, navigation, transitions, field projections and filtering |
| `src/staff/api.js`, `src/staff/useRemote.js` | Session, reads, private images, confirmed commands and cancellable requests |
| `src/staff/StaffWorkspace.jsx`, `src/staff/StaffMap.jsx`, `src/staff/Dialogs.jsx`, `src/staff/staff.css` | Responsive admin and moderator views, GIS, drawers and confirmations |
| `src/staff/fixtures.js` | Development preview records |
| `src/Analytics.jsx`, `src/CommunityIntelligence.jsx`, `src/Records.jsx` | Climate and population dashboard and public form validation |
| `src/staff.test.js`, `scripts/check-staff.mjs`, `package.json`, `package-lock.json` | Permission, adapter, workflow and browser regression checks |
| `frontend-review/screenshots/admin-users.png`, `frontend-review/screenshots/moderator-mobile.png` | Browser captures of synthetic previews |
| `docs/ADMIN_FRONTEND_CONTRACT.md` | Backend handoff, permissions and review instructions |
