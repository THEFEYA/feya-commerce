# Reduce CI-induced live storefront load without reducing release assurance

Draft, 2026-12-03. No production deploy, database or Search Release change, no V4 cutover.

## Evidence
DUB edge logs 00:00–14:56 UTC: 2,812 V3 GETs, 12 HTTP 500, upstream p50 349 ms / p95 2785 ms; 3,499 PDP GETs. Peak minutes 11:46 (106 catalogue + 208 detail reads), 10:47 (95 + 208), 14:29 (79 + 209) align with PR validation start times. Direct run 47123128162/job 144312152211 reports 229 index HTTP checks at 14:08:28 UTC, verdict PR_SNAPSHOT_ONLY, NOT_EXACT_MAIN_PUSH. Avoidable internal load is confirmed; not every request or timeout can be attributed to CI.

v15 fixture stale (229). Actual active v23 235 items: 232 index paths (207 identical PDPs, 25 other routes) and 3 utility noindex. Live sitemap HTTP 200 exact equality with DB; three added collection paths only. Historical fixtures retained.

## Bounded policy
PR only: all 25 non-PDP + 12 deterministic PDPs (37 index HTTP checks), concurrency 2, one attempt. Explicitly report 195 not individually checked. Exact entire 232-path sitemap, utility/filter/robots/redirect checks, full-stream Shop/collections and isolated browser tests remain. Main/manual: all 232 HTTP checks, concurrency 3, existing 3 attempts, exact production SHA barrier unchanged. Strict evidence requires full v23 scope and exact identity, rejects sampled proof; historical receipts supported. Separate test coverage. Workflows unchanged. Old branches must rebase/adopt fix before benefiting.

No claim of live speed improvement yet. Measure API call volumes and errors after an approved rollout. Keep V4 dormant; production-region benchmark still separate. No public diagnostics.
