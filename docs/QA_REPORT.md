# Integrated release checks

See [core tests and results](CORE_ENGINE.md) for the integrated release. The historical report below covers the earlier frontend branch only. Its fixture and release checklist were superseded by the dynamic planner, Supabase reads and published documentation.

---

# ReliefSync QA report

**Decision for the team leader:** the local synthetic demo is ready for review. Submission still needs a verified public HTTPS app, public video and exact merged submission SHA. The tested frontend has no live allocation engine or synchronized backend.

## Scope and provenance

Audited December 31, 2026, Bangladesh time. Original workspace was clean on feature/frontend at c31b403. Fetch and push remote was https://github.com/Toufiqul-27/reliefsync.git. The assigned branch began at d91a3c8, zero commits ahead and four behind origin/main. An isolated worktree fast-forwarded docs/qa to d5625a2 without conflicts. Browser tests below used the production build of that baseline and the final QA fixes on docs/qa. The frontend worktree was preserved. Build output and test-driver dependencies were excluded from staging. Starter artwork remains tracked; no removal was required for the demo.

The separate core-engine SQL at 4352161 was inspected statically. No database deployment or authenticated write exercise was performed. Database, frontend and public deployment should be retested together after integration.

## Functional evidence

Headless Microsoft Edge on Windows, Playwright driver installed outside the project, fresh browser storage. Desktop checks used a local production preview. Mobile checks used a 390 × 844 CSS-pixel viewport. Each PASS below describes the exercised behavior.

| Area | Result | Exercise and observation |
|---|---|---|
| Navigation | PASS | Followed all eight sidebar links and checked destination headings. |
| Dashboard | PASS | Food showed 100 available, 170 demand, 70 unmet, 30 excess and 59% coverage. Switching to Water produced 240, 420, 200 and 0. |
| Inventory | PASS | Added a new owner/type pair, edited its quantity from 23 to 27 and reloaded. The edited value persisted locally. |
| Village needs | PASS | Created a distinct village/type need, edited to 27 and checked its row after reload. |
| Form validation | PASS | In both forms checked required, negative and fractional quantities, duplicate warning and disabled save, then saved a valid distinct pair. |
| Duplicate relief detection | PARTIALLY IMPLEMENTED | Dashboard showed 30 excess kits despite a separate village shortage. Duplicate owner/type form records are blocked. No delivery ledger or cross-organization duplicate shipment detection in the tested app. |
| Priority-based allocation | NOT IMPLEMENTED | Ran the example before editing and saw 30 additional kits fulfilled. After changing records the control was disabled. The preview reads a fixed mapping and has no general priority solver. |
| Transport accessibility matching | PARTIALLY IMPLEMENTED | Requested a displayed partnership and verified Requested persisted after reload. Code pairs boat-access needs with another organization's positive transport stock. Vehicle subtype, route feasibility, simultaneous capacity and dispatch are unverified. |
| Analytics | PASS | Opened Reports, checked organization contributions and rendered Recharts SVG on the original dataset. Food metric calculations also passed the unit tests. Delivered utilization is unavailable. |
| Map | PASS | Filtered to Medicine, counted one village plus three organization markers and opened the Rajnagar popup. |
| Empty and error feedback | PASS | Unmatched searches on both forms showed empty states. Intercepted and aborted map tile requests, then verified the error message and location directory. |
| Mobile navigation and layout | PASS | Opened mobile navigation on each route, followed all eight links and checked document width did not exceed 390 px. No physical-device or cross-browser visual review. |
| Browser console | PASS | Fixed the implicit favicon.ico 404 and repeated normal desktop checks with zero console errors or uncaught page exceptions. The deliberately blocked tile test generated expected network errors. |

## Commands and fixes

- Ran npm install. npm reported zero known vulnerabilities in that installation. The lockfile stayed unchanged.
- Ran npm run build and npm run lint successfully before and after fixes. No npm test script exists. Ran node --test src/data.test.js directly. Both tests passed, covering per-village excess, shortage, empty demand and fixture compatibility.
- Reproduced duplicate owner/type records in both local forms. SQL defines unique pairs. Blocked new conflicting combinations while allowing an existing row to retain its own pair. Older browser data can already contain duplicates; no automatic reconciliation was attempted.
- Added a favicon link to the existing asset, expanded .gitignore for .env and .env.* and kept .env.example eligible. git check-ignore confirmed .env, .env.production and .env.local.
- Scanned tracked files at main, docs/qa and core-engine for recognizable privileged-key, token, JWT and private-key patterns, using filename-only output. No matches appeared. No .env paths appeared in fetched history. This was a targeted check, not an exhaustive credential audit.
- Updated README and public demo notes to identify the Codex-generated frontend and local-only behavior. No percentage of human or AI effort was inferred.

## Integration findings for the team leader

1. The frontend and SQL migration currently live on separate development histories. Agree on UUID mapping, policy tests, read/write contract, and allocation aggregation by village and type before promising shared inventory.
2. Read-only demo policies in the migration do not support shared edits. Preserve RLS; test demo-only reads and authorized writes in a dedicated Supabase project.
3. The transport fixture models trips, not boat-specific stock. Confirm transport type, capacity and road restrictions before presenting a recommendation as executable.
4. This run did not verify an externally deployed site, real deliveries, inter-user requests, printing on a physical printer or iOS/Safari behavior.

## Submission checklist

| Item | Status and owner action |
|---|---|
| Project title and alignment | ReliefSync; Domain C, SDG 17, Target 17.17 documented. |
| Public repository | GitHub API returned private=false for Toufiqul-27/reliefsync. |
| Public HTTPS application | Unverified. Repository homepage was empty, Pages was disabled and GitHub returned zero deployment records. Leader should supply and test the public link in a signed-out session. |
| Public documentation | README, this report and public/frontend-notes.txt are prepared on docs/qa. Merge and verify that documentation is accessible at the submitted revision and from the deployed app. |
| Credentials | Local frontend has no login. If authentication is introduced, provide working pre-created demo roles through the official submission process. |
| Public video | No verified URL or duration. Record at most three minutes, disclose synthetic fixtures and test signed-out playback. |
| Exact submitted commit | Leader must record the final integrated SHA, deploy that revision and verify the portal entry before cutoff. A QA branch commit is not the submitted revision. |
| Simulation disclosure | README and app-linked notes describe synthetic data, local requests, fixed recommendations and AI assistance. Repeat these limitations in the video. |

