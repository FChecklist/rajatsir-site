# Knowledge: startup.rajatsir.com one-page rebuild (v1.1.0)

Current version: **1.1.2** (release date 2026-12-01). Deploy only from a new worktree holding `wrangler.toml`, `functions/` and `dist`, and build with `VITE_TURNSTILE_SITEKEY` set to the real public site key.

**What it is.** One page: owner story, then a free 30-minute call booking. Repo `FChecklist/rajatsir-site` (React 19, pre-rendered, Cloudflare Pages + Functions + D1 `rajat-startup-coach-ledger`, Pages project `rajat-agarwal-startup-coach`). The older `FChecklist/startup-coach-site` repo is the first (October) coach site and is not the one built here.

**How to unhide the earlier site.** In `src/content/site.ts` set `LEGACY_HOME = true` (shows the long home page and the old navigation again), rebuild. Nothing was deleted: Home, Founders, Colleges, enquiry forms, payment (`/api/checkout`, `/api/verify`), e-mail sign-in, `/pricing`, terms, privacy. The dist tests marked `legacyTest` run again automatically.

**Booking rules (src/shared/booking.ts).** India time. 31 dates, from today+31 (the 4-week wait list) to today+61, rolling daily (`FIRST_OFFSET_DAYS`, `WINDOW_DAYS` in the file). Four slots a day, only 11:00 to 11:30 AM can be booked. To open more slots later, change `slotsForDay` and `validateBooking`, then the tests. Bookings are rows in `call_bookings`; read them with the Cloudflare dashboard (D1 console): `SELECT slot_date, name, mobile, email, purpose FROM call_bookings ORDER BY slot_date`. To free a day, delete its row. Nothing is e-mailed or sent by SMS.

**Environment.** Needs the D1 binding `DB` and the secret `IP_SALT_SECRET` (already used by the enquiry form). Without the secret the booking answers 500 `misconfigured` rather than store a raw IP.

**Deploy (owner decision, after an audit PASS by a different session).** `bun run build`, `bun test --isolate`, then the runbook in `docs/DEPLOY-RUNBOOK.md`. Rollback: redeploy the previous Pages deployment.

**llms.txt (v1.1.1).** `public/llms.txt` is a hand-kept summary for AI assistants; keep it equal to what the pages say (prices, booking window, links use the canonical origin `SITE.origin`). `tests/llms.test.ts` checks it against the build. Its `Content-Type` rule is in `public/_headers`.
