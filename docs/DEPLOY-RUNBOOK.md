# Deploy runbook


Today (1 Dec 2026) `https://www.rajatsir.com` and `https://rajatsir.com` were only a 301 redirect to `https://startup.rajatsir.com` (checked 1 Dec 2026). The site's origin is now `https://startupcoach.rajatsir.com` (owner decision 10 Dec 2026); keep www and apex in any allow-list (the pay-frame allow-list is in the IT Services repo, not checked here).

## Where things are
- Live project: Cloudflare Pages `rajat-agarwal-startup-coach`. **Rollback target for the 1.4.2 deploy: deployment `97ca550b` (version 1.4.1, the deployment before 1.4.2; Pages Functions working; checked with `wrangler pages deployment list`). Earlier: `ca7eb05f` (1.4.0 from commit e9a0fa1). Do not roll back to `4ec6c6f2` (no Pages Functions).** **For 1.4.5.1 the rollback target is NOT 1.4.2 (`97ca550b`).** Read the live 1.4.5 deployment id from the Pages dashboard (Deployments) first; it is not recorded in this repository. Rolling back to 1.4.5, or to `9654688d` (version 1.4.4), re-serves the unapproved draft pages and the contact data, so fix forward is the only safe path for 1.4.5.1.
- Database: D1 `rajat-startup-coach-ledger` (id in `wrangler.toml`). The new tables (`enquiries`, `rate_hits`, `outbox_emails`, `email_login`, `email_login_log`) are created automatically on first use by `functions/_lib/schema.ts` (the API token on this laptop has no D1 rights, so migrations cannot be run from here). `migrations/0004` and `0005` are the same statements; `tests/schema.test.ts` fails if the two ever differ.
- Proof Forge: its own project `proof-forge` (https://proof-forge.pages.dev, live, HTTP 200). The confirmation e-mail's access link points there via `APP_URL` (default). Not changed by this work.

## Done (for the record)
1. Free Turnstile widget `rajatsir-one-page` created for rajatsir.com, www.rajatsir.com and the pages.dev address. Its site key is baked into the build (`VITE_TURNSTILE_SITEKEY`); its secret is a Pages secret.
2. Pages secrets: `TURNSTILE_SECRET`, `AUTH_SECRET`, `IP_SALT_SECRET` (all three names were seen present with `wrangler pages secret list`, 12 Dec 2026; values never printed). All 8 existing secrets (Razorpay keys, webhook secret, Resend, ledger key, access secret, central payment key, owner e-mail) were checked present afterwards.
3. `VITE_TURNSTILE_SITEKEY=<site key> bun run build`, all tests green, then `wrangler pages deploy dist --project-name rajat-agarwal-startup-coach --branch main`.
4. Live checks: pages, redirects, headers, `/api/auth/start` with a bad bot token = 403, `/api/checkout` without a verified e-mail = 401, owner ledger without key = 404, all five in-page anchors land under the header (`docs/evidence/live-http-check.txt`, `live-check.mjs.txt`).

## 4b. Steps for v1.4.0 (owner or BOSS, before and at deploy)
1. **Booking e-mail sender.** In the Cloudflare dashboard (Email, Email Sending) onboard `rajatsir.com` for sending and add the DNS records it asks for. The sender is `booking@rajatsir.com`. Replies go to `rajatsiroffice@gmail.com` through the Reply-To header.
2. **Pages secrets** on project `rajat-agarwal-startup-coach` (names only here, values never in git): `CLOUDFLARE_EMAIL_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
3. **The switch.** Set `BOOKING_MAIL_LIVE` to exactly `1` only at deploy time. Any other value, or unset, means no booking e-mail is sent and the page does not say a confirmation is on its way.
4. **After deploy:** make one real test booking and check that the booker gets the confirmation, `rajatsiroffice@gmail.com` gets the alert, and a reply to the booker's mail reaches that Gmail.
5. **Retention job (owner runs it).** The 365-day promise in the Terms and the Privacy Notice (booking details deleted 365 days after the date of the discussion) is kept only if the job runs. The owner calls `POST /api/owner/retention` with the header `Authorization: Bearer <OWNER_LEDGER_KEY>`; without `?apply=1` it only counts, and it deletes only when the call has `?apply=1` **and** the secret `RETENTION_LIVE` is `1`. It is **not scheduled yet**: schedule it (for example weekly) before the 365-day promise is relied on, and until then run it by hand at least monthly.
6. **Checkout is closed (owner decision, 10 Dec 2026).** `/api/checkout` answers 410 whatever `PAYMENT_LIVE` is set to, so no order can be opened from this site. `PAYMENT_LIVE` no longer has any effect. Payments go only through IT Services by Rajat Agarwal.

## 6. First live sign-in (owner, 2 minutes, normal browser)
Open the page, press "Book your seat", type your e-mail, press "E-mail me the code". Check: the e-mail arrives (code and link), the code or the link signs you in, the pay form appears. Automated tests cannot do this on the live site because Cloudflare's real bot check does not accept automated browsers (the same flow is tested end to end locally with Cloudflare's test key). If the code e-mail does not arrive, check Resend's dashboard and that `coaching@veridian-aios.com` is still a verified sender.

## 7. Real payment test (owner only)
Use the footer's "Test a payment (₹1)" and one real booking or a refunded test, to confirm the ledgers A/B/C match and the confirmation e-mail with the Proof Forge link arrives.

## 5. DNS cutover (owner step; not checked in this release)
The DNS host and zone for rajatsir.com are not checked in this release (owner to confirm). Pick one:
- **Recommended:** add the zone `rajatsir.com` to Cloudflare (free), copy every existing record first (**especially MX/TXT for e-mail**), then change the nameservers at the current DNS host to the two Cloudflare gives you. Then in the Pages project, Custom domains: add `rajatsir.com` and `www.rajatsir.com` (Cloudflare creates the records). Add `app.rajatsir.com` to the `proof-forge` project the same way.
- Or keep the current DNS host DNS: CNAME `www` to `rajat-agarwal-startup-coach.pages.dev` and forward the bare domain to `www` (the current DNS host cannot CNAME the apex).
**Do these two things in the same sitting, or payments from rajatsir.com will not open:**
1. IT Services site (`C:\ct\itservices-site`, `build.py`): add `https://www.rajatsir.com`, `https://rajatsir.com` and the live origin `https://startupcoach.rajatsir.com` to the pay-frame allow-list (`ALLOWED` in `payframe/pay.js` and `frame-ancestors` in `_headers`), rebuild and deploy that site. Until then booking works on the pages.dev address only.
2. Proof Forge: if `app.rajatsir.com` should be its address, set `APP_URL=https://app.rajatsir.com` on the coach project (secret/var) so the access link uses it.
After cutover: submit `https://startup.rajatsir.com/sitemap.xml` in Google Search Console (the site's canonical origin); keep the current DNS host hosting untouched for a week as a rollback; check `/about-rajatsir.php` redirects to `/#about`.

## Rollback
Pages project, Deployments, open the rollback target for the deploy in question (for the 1.4.2 deploy: `97ca550b`, version 1.4.1), then "Rollback to this deployment". For 1.4.5.1 do not use `97ca550b`: read the live 1.4.5 deployment id from the Pages dashboard, and note that rolling back to 1.4.5 or to `9654688d` re-serves the unapproved draft pages and the contact data, so fix forward is the only safe path (see the CHANGELOG 1.4.5.1 Rollback line). Older deployments: `ca7eb05f` (1.4.0 from commit e9a0fa1), `b7ce5d11` (1.3.x era, commit 067ecc4, live 11 Dec 2026). Never `4ec6c6f2` (no Pages Functions). Secrets and the database are unaffected (the new tables are harmless to the old site).

## Handling a data request (DPDP)
In the Cloudflare dashboard, D1, `rajat-startup-coach-ledger`, Console: `SELECT * FROM enquiries WHERE email = 'x@y.z'` (export), `DELETE FROM enquiries WHERE email = 'x@y.z'` (erase), same for `email_login`. Booking records (1st discussion): `SELECT * FROM call_bookings WHERE email = 'x@y.z'` (export), `DELETE FROM call_bookings WHERE email = 'x@y.z'` (erase). Paid rows are billing records and are kept as the Privacy Notice says. Enquiries older than 18 months are deleted only when the owner runs the retention job with `RETENTION_LIVE=1` (not yet scheduled).

## Local run
```
copy .dev.vars.example .dev.vars
bun install
bun run build:local
node C:\ct\tools\wrangler3\node_modules\wrangler\bin\wrangler.js d1 migrations apply rajat-startup-coach-ledger --local
node C:\ct\tools\wrangler3\node_modules\wrangler\bin\wrangler.js pages dev dist --port 8788 --local
```
(Since v1.3.0 a plain `bun run build` stops when `VITE_TURNSTILE_SITEKEY` is empty. For local runs use `bun run build:local`, which sets `ALLOW_TEST_SITEKEY=1`. Build **without** the key for local runs: the default is Cloudflare's always-pass test key. With the real key the widget refuses localhost.)
