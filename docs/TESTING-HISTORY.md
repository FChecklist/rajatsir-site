# Testing history: rajatsir-site (P09 Rajat Sir startup coach)

Last updated 17 Dec 2026.

## 1. Scope and sources

- **Product.** P09 Rajat Sir startup coach, live at startup.rajatsir.com. Repo `FChecklist/rajatsir-site`, default branch `master`.
- **Window.** 18 Oct 2026 to 17 Dec 2026. GitHub run dates are UTC dates.
- **Master note.** https://github.com/FChecklist/ops-register/blob/docs/testing-60-days-2026-12-17/portfolio/TESTING-COMMON-2026-12-17.md (section 10 covers this product; the branch is on `FChecklist/ops-register` pull request 286, not merged).
- **Registry.** Rows 63, 71, 77, 100, 101, 108 to 111 in `tests.csv` (ops-register). "Row N" means line N of that file. Row text is in master note section 10.
- **CI source.** Per-repo GitHub Actions snapshot taken 17 Dec 2026 (`gh run list`). Counts are runs, not test cases.
- **Audit files.** Named in master note section 16 (folder `audit-reports-p09`). Not opened for this document.
- **Saved outputs in the repo.** `docs/evidence/` holds saved outputs (for example `bun-test-all.txt`, `playwright-e2e.txt`, `lighthouse-6-runs-final.txt`, `mutation-check.txt`). They were not opened for this document.
- **Repo's own test commands.** Section 6.

## 2. Dated test and check runs

Layer names follow the master note.

| Date | Layer | What | Count or result | Commit | Source |
|---|---|---|---|---|---|
| 2026-12-12 | ci (build, typecheck, tests) | Version 1.4.0 | PASS. All steps success; exact test counts not in the CI log | eb90385 | row 63; run 48941967787 |
| 2026-12-12 | ci (build, typecheck, tests) | Version 1.4.1 | PASS. All steps success | bfca2fb | row 71; run 48946573039 |
| 2026-12-12 | ci (build, typecheck, tests) | Version 1.4.2 (includes 3 new tests) | PASS. All steps success | 131dd62 | row 77; run 48952891287 |
| 2026-12-15 | unit | Version 1.4.3, unit and dist tests (bun) | 202 of 202 PASS, 0 fail. Run on laptop before deploy; log unrecorded | 68269be8d6be | row 100 |
| 2026-12-15 | live smoke check | Version 1.4.3 live verify (read-only) | 8 probes PASS: version.json 1.4.3; pages 200; checkout 410; bad bot token 403; owner ledger without key 404 | 68269be8d6be | row 101 (unrecorded) |
| 2026-12-17 | unit and integration | PR 21 tested tree (local run) | 205 pass, 0 fail (3179 expect calls). Output not saved to a file | 9400b19 | row 108 |
| 2026-12-17 | ci (p09-build) | PR 21 head | PASS (success) | e26e4393b4 | row 109; run 49977821900 |
| 2026-12-17 | unit and integration | PR 22 head (local run) | 213 pass, 0 fail, including 8 in `tests/host-redirect.test.ts` | 5e1d51131a5 | row 110 |
| 2026-12-17 | ci (p09-build) | PR 22 head | PASS (success) | 5e1d51131a5 | row 111; run 49980635360 |
| 2026-12-17 | independent audit | PR 21 audit A (see table below) | FAIL on 9400b19 | 9400b19 | master note section 16 |

Independent audit files for this product (master note section 16, folder `audit-reports-p09`). Date is as the note gives it.

| Audit file | Head SHA | Verdict | Date |
|---|---|---|---|
| audit-A-9400b19.md | 9400b19 | FAIL | 2026-12-17 |
| audit-A2-e26e439.md | e26e439 | PASS | 2026-12-17 |
| audit-A3-5e1d511.md | 5e1d511 | PASS | unverified |
| audit-B-9400b19.md | 9400b19 | FAIL | unverified |
| audit-B2-e26e439.md | e26e439 | PASS | unverified |
| audit-B3-5e1d511.md | 5e1d511 | PASS | unverified |

The master note also says `audits.csv` holds 35 rows mapped to P09 in window (25 PASS, 8 FAIL, 2 other). Those rows were not itemised here.

## 3. CI run counts per workflow in window

Source: `gh run list` snapshot of 17 Dec 2026 (repo data file). All 38 runs fetched are in the window.

| Workflow | In window | Success | Failure | Cancelled or skipped | Oldest to newest (UTC) |
|---|---|---|---|---|---|
| p09-build | 38 | 29 | 9 | 0 | 2026-12-12 to 2026-12-17 |

## 4. Latest run per workflow

| Workflow | Date and time (UTC) | SHA | Branch | Result | Run |
|---|---|---|---|---|---|
| p09-build | 2026-12-17 05:04 | 5e1d51131a501cdfeac2e0626d38279c4fbadb48 | feat/p09-1.4.5-host-redirect | success | https://github.com/FChecklist/rajatsir-site/actions/runs/49980635360 |

The snapshot lists the newest run on any branch only. The PR 22 squash title is on `master` as commit 7183e60 (17 Dec 2026, "release(rajatsir): 1.4.5 host redirect ... (#22)").

## 5. Known failures and flaky results

- **Failed runs.** 9 of 38 `p09-build` runs in window failed. The master note says the failures are on 14 Dec 2026, for example SHA 9f9fa48a7 (run 49328832830). The per-run list is not in the snapshot: the other failing runs are unverified.
- **Owner-named failures.** None named for this product in master note section 15.
- **Flaky.** None recorded in the registry for this product.

## 6. How to run each suite

Commands are listed from `package.json`, `README.md` ("Test it") and `.github/workflows/p09-build.yml`. They were not run for this document.

| Suite | Command | Where it is defined |
|---|---|---|
| Typecheck | `bun run typecheck` (runs `tsc --noEmit`) | `package.json`, CI step |
| Build | `bun run build` (client, SSR and pre-render). For a local build with the test site key: `bun run build:local` | `package.json`, README |
| Unit and integration | `bun test test tests` (build first; the tests include built `dist/` checks) | `package.json`, README, CI step "bun test test tests" |
| Mutation check | `node scripts/mutation-check.mjs` (breaks 19 behaviours on purpose; expects a failing test for each) | README "Test it" |
| Browser e2e | `bun run e2e` (needs `bun run preview` running; one Playwright smoke and axe check) | `package.json`, README |
| Lighthouse | `node scripts/lighthouse.mjs` (mobile, 6 pages; heavy) | `package.json`, README |

CI (`p09-build`) runs: `bun install --frozen-lockfile`, `bun run typecheck`, `bun run build`, `test -f dist/index.html`, `bun test test tests`.

## 7. Gaps and owner test steps still open

- **Real booking and mail test (T1, open).** One real free booking and one mail test at startup.rajatsir.com (master note sections 10 and 19).
- **Sender not verified.** The Resend sender for rajatsir.com is not verified (master note section 10).
- **Payments.** Checkout returns 410 on the live site (row 101), so no real payment test exists for this product.
- **Security.** No SAST, DAST or pen-test record in the registry for this product (master note section 20).
- **Performance.** Lighthouse and evidence files are in the repo, but no registry row records a run in window.
- **Startup-coach site.** No CI runs in window for the separate `startup-coach-site` (master note section 10).

## 8. Source problems and unverified values

- Rows 100, 101 and 108 have no saved log (`unrecorded` or local run only).
- Row 63 gives no exact test count ("exact counts not in CI log").
- PR 21 (head e26e439, tested tree 9400b19) is not an ancestor of `origin/master` in the clone at 17 Dec 2026. PR 22 was squash-merged as 7183e60 (same title as head 5e1d511), so 5e1d511 is not an ancestor either. The PR state of PR 21 was not checked here.
- Master note section 10 says the 9 failed `p09-build` runs are on 14 Dec 2026. The snapshot does not list them by date (see section 5).

## 9. Master note

https://github.com/FChecklist/ops-register/blob/docs/testing-60-days-2026-12-17/portfolio/TESTING-COMMON-2026-12-17.md
