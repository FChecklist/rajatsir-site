# Checklist with evidence

[x] done and proven, [~] done with a stated limit, [ ] not done (owner or later). Evidence files are in `docs/evidence/`. Commit ids: `git log` in this repo.

## Phase 1 Inventory
- [x] Whole mirror read (144 files + crawl log) and every page, section, field, link, image group, e-mail, phone and SEO tag listed before code: `docs/PARITY.md` (sections 1 to 9), then the merge override at its top.
- [x] Found that the live site was two page generations with placeholder pages and a public bank account: `docs/PARITY.md` section 0, `docs/DECISIONS.md` M-08, D-01.

## Phase 2 to 3 Scaffold, pages
- [x] React 19 + TypeScript strict + Vite, pre-rendered static HTML for every route: `evidence/build.txt` (8 pages), `tests/dist.test.ts`.
- [x] One single page with founders, booking, colleges, about, FAQ; legal pages kept: `src/pages/Home.tsx`, `evidence/playwright-e2e.txt` ("home is one page").
- [x] Every old URL 301-maps: `public/_redirects`, `tests/redirects.test.ts` (14 cases + loop check), live: `evidence/live-http-check.txt`.
- [x] No WhatsApp, no SMS, no bank details on the site: `tests/dist.test.ts` ("no WhatsApp anywhere...").

## Phase 4 Back end
- [x] Enquiry/appointment Function -> D1 -> owner e-mail (Resend, stub locally): `tests/enquiry.test.ts`, e2e "college enquiry".
- [x] E-mail sign-in, option 1 six-digit code and option 2 sign-in link, in one e-mail; verified e-mail kept up to 400 days: `functions/_lib/auth.ts`, `passcode.ts`, `session.ts`; `tests/auth.test.ts` (20 tests: format, uniform draws, expiry, single use, replay, lockout, wrong subject, constant-time compare, no digits stored); e2e code path and link path.
- [x] Payment through IT Services by Rajat Agarwal / Razorpay: the Coach functions and their 94 tests carried over (`test/`), `checkout` now needs a verified e-mail (`tests/auth.test.ts` "payment is gated").
- [~] **Real payment end to end not run** (card/UPI entry is owner-only).

## Phase 5 PWA, performance
- [x] Installable PWA (manifest, maskable icon, service worker, offline page, update prompt): `tests/dist.test.ts` PWA test; stays available offline once visited.
- [x] Browser keeps the sign-in about a year and renews it on every visit: `tests/auth.test.ts` "stay signed in", e2e "sign-in LINK ... after a reload".
- [x] Performance budget: `docs/PERF.md`, `evidence/lighthouse-6-runs-final.txt`. [~] Home page meets it in most runs, worst run 82 on a busy laptop.

## Phase 6 Audit, test, gap fix, test
- [x] Unit/integration: **176 pass, 0 fail** (`evidence/bun-test-all.txt`); typecheck clean (`evidence/typecheck.txt`).
- [ ] Seen-to-fail: `scripts/mutation-check.mjs` plants 19 breaks and expects a failing test for each. The result is in the CI run log named in CHANGELOG.md (1.4.6), not in a saved file.
- [x] Browser tests on the real Functions + local D1: **6 of 6 pass** (`evidence/playwright-e2e.txt`): both sign-in options, enquiry stored + mailed, booking gate and polite failure, in-page anchors, axe (WCAG 2 A/AA/2.1 AA: no serious or critical).
- [x] Gaps found by the audit and fixed (each with a test or a recorded measurement): public bank details removed; duplicate form ids (a real accessibility bug) fixed; Turnstile loading race fixed; hero layout shift CLS 0.17 found with a recorder and fixed; `content-visibility` broke in-page links (found on the live site) and was narrowed; form pressed before it woke up could submit natively (put details in the address bar): submit guard added; privacy notice updated for sign-in cookie and college forms; first-use table creation added because the deploy token has no D1 rights.
- [x] Security review: `docs/SECURITY.md` (threat table + what is not covered).

## Phase 7 Docs
- [x] README, PARITY, CHECKLIST, PERF, SECURITY, PRIVACY, DEPLOY-RUNBOOK, DECISIONS.

## Deploy and go live
- [x] Deployed to the Startup Coach Cloudflare project (pages.dev), all 8 existing secrets verified present, 3 new secrets set: `docs/DEPLOY-RUNBOOK.md` "Done", `evidence/live-http-check.txt`.
- [x] Live smoke: pages 200, 14 redirects, CSP and frame headers, payment gate 401, bot check 403, owner ledger 404, all anchors land: `evidence/live-http-check.txt`.
- [ ] rajatsir.com DNS (owner, BigRock) and the IT Services pay-frame allow-list for rajatsir.com: runbook step 5.
- [ ] First live code-by-e-mail sign-in in a normal browser (automation cannot pass Cloudflare's real bot check): runbook step 6.
- [ ] Real payment test: runbook step 7.

## Go to market (owner actions, nothing was sent or posted by this session)
- [ ] After DNS: submit the sitemap in Google Search Console; install the PWA on your phone.
- [ ] Share `https://www.rajatsir.com/#book` with founders and `/#colleges` with college contacts; the enquiry and appointment forms e-mail the owner mailbox (address to be approved by the owner).
