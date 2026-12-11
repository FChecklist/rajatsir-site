# Deploy runbook

Status 24 Oct 2026: **steps 1 to 4 below are DONE** (the site is live on its pages.dev address). **Step 5 (DNS) is NOT done**: only the owner can change rajatsir.com's DNS (it is at BigRock, not in Cloudflare). Wrangler 3 is at `C:\ct\tools\wrangler3`.

Today (1 Dec 2026) `https://www.rajatsir.com` and `https://rajatsir.com` are only a 301 redirect to `https://startup.rajatsir.com`, which is the site's single origin (canonical, sitemap, robots, llms.txt); keep www and apex in the allow-lists below anyway.

## Where things are
- Live project: Cloudflare Pages `rajat-agarwal-startup-coach` (production = https://rajat-agarwal-startup-coach.pages.dev). Deployment `ec5f990a` is an earlier merged site (id from an older note; not verified against the live deployment). **Rollback target for the next deploy: deployment `b7ce5d11-a11d-4841-832c-acd3f3427ca5` (live now, 1.4.0, commit 067ecc4, checked read-only in Cloudflare Pages). Previous version 1.3.1 = `c2464dde-344e-470f-82b7-553b83b584f2`. The older note naming `5efe8d96` is superseded and unverified.**
- Database: D1 `rajat-startup-coach-ledger` (id in `wrangler.toml`). The new tables (`enquiries`, `rate_hits`, `outbox_emails`, `email_login`, `email_login_log`) are created automatically on first use by `functions/_lib/schema.ts` (the API token on this laptop has no D1 rights, so migrations cannot be run from here). `migrations/0004` and `0005` are the same statements; `tests/schema.test.ts` fails if the two ever differ.
- Proof Forge: its own project `proof-forge` (https://proof-forge.pages.dev, live, HTTP 200). The confirmation e-mail's access link points there via `APP_URL` (default). Not changed by this work.

## Done (for the record)
1. Free Turnstile widget `rajatsir-one-page` created for rajatsir.com, www.rajatsir.com and the pages.dev address. Its site key is baked into the build (`VITE_TURNSTILE_SITEKEY`); its secret is a Pages secret.
2. New Pages secrets: `TURNSTILE_SECRET`, `AUTH_SECRET`, `IP_SALT_SECRET`. All 8 existing secrets (Razorpay keys, webhook secret, Resend, ledger key, access secret, central payment key, owner e-mail) were checked present afterwards.
3. `VITE_TURNSTILE_SITEKEY=<site key> bun run build`, all tests green, then `wrangler pages deploy dist --project-name rajat-agarwal-startup-coach --branch main`.
4. Live checks: pages, redirects, headers, `/api/auth/start` with a bad bot token = 403, `/api/checkout` without a verified e-mail = 401, owner ledger without key = 404, all five in-page anchors land under the header (`docs/evidence/live-http-check.txt`, `live-check.mjs.txt`).

## 4b. Steps for v1.4.0 (owner or BOSS, before and at deploy; this list does not record which steps are done)
1. **Booking e-mail sender.** In the Cloudflare dashboard (Email, Email Sending) onboard `rajatsir.com` for sending and add the DNS records it asks for. The sender is `booking@rajatsir.com`. Replies go to `rajatsiroffice@gmail.com` through the Reply-To header.
2. **Pages secrets** on project `rajat-agarwal-startup-coach` (names only here, values never in git): `CLOUDFLARE_EMAIL_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
3. **The switch.** Set `BOOKING_MAIL_LIVE` to exactly `1` only at deploy time. Any other value, or unset, means no booking e-mail is sent and the page does not say a confirmation is on its way.
4. **After deploy:** make one real test booking and check that the booker gets the confirmation, `rajatsiroffice@gmail.com` gets the alert, and a reply to the booker's mail reaches that Gmail.
5. **Retention job (owner runs it).** The 365-day promise in the Terms and the Privacy Notice (booking details deleted 365 days after the date of the discussion) is kept only if the job runs. The owner calls `POST /api/owner/retention` with the header `Authorization: Bearer <OWNER_LEDGER_KEY>`; without `?apply=1` it only counts, and it deletes only when the call has `?apply=1` **and** the secret `RETENTION_LIVE` is `1`. It is **not scheduled yet**: schedule it (for example weekly) before the 365-day promise is relied on, and until then run it by hand at least monthly.
6. **Checkout is closed (owner decision, 10 Dec 2026).** `/api/checkout` answers 410 whatever `PAYMENT_LIVE` is set to, so no order can be opened from this site. `PAYMENT_LIVE` no longer has any effect. Payments go only through IT Services by Rajat Agarwal.

## 5. DNS cutover (owner, when ready)
rajatsir.com's DNS is at BigRock; the zone is not in the Cloudflare account. Pick one:
- **Recommended:** add the zone `rajatsir.com` to Cloudflare (free), copy every existing record first (**especially MX/TXT for e-mail**), then change the nameservers at BigRock to the two Cloudflare gives you. Then in the Pages project, Custom domains: add `rajatsir.com` and `www.rajatsir.com` (Cloudflare creates the records). Add `app.rajatsir.com` to the `proof-forge` project the same way.
- Or keep BigRock DNS: CNAME `www` to `rajat-agarwal-startup-coach.pages.dev` and forward the bare domain to `www` (BigRock cannot CNAME the apex).

**Do these two things in the same sitting, or payments from rajatsir.com will not open:**
1. IT Services site (`C:\ct\itservices-site`, `build.py`): add `https://www.rajatsir.com` and `https://rajatsir.com` to the pay-frame allow-list (`ALLOWED` in `payframe/pay.js` and `frame-ancestors` in `_headers`), rebuild and deploy that site. Until then booking works on the pages.dev address only.
2. Proof Forge: if `app.rajatsir.com` should be its address, set `APP_URL=https://app.rajatsir.com` on the coach project (secret/var) so the access link uses it.

After cutover: submit `https://www.rajatsir.com/sitemap.xml` in Google Search Console; keep BigRock hosting untouched for a week as a rollback; check `/about-rajatsir.php` redirects to `/#about`.

## 6. First live sign-in (owner, 2 minutes, normal browser)
Open the page, press "Book your seat", type your e-mail, press "E-mail me the code". Check: the e-mail arrives (code and link), the code or the link signs you in, the pay form appears. Automated tests cannot do this on the live site because Cloudflare's real bot check does not accept automated browsers (the same flow is tested end to end locally with Cloudflare's test key). If the code e-mail does not arrive, check Resend's dashboard and that `coaching@veridian-aios.com` is still a verified sender.

## 7. Real payment test (owner only)
Use the footer's "Test a payment (₹1)" and one real booking or a refunded test, to confirm the ledgers A/B/C match and the confirmation e-mail with the Proof Forge link arrives.

## Rollback
Pages project, Deployments, open the deployment that was live before this release (for the next deploy that is `b7ce5d11`, the 1.4.0 site live now; it is the rollback target, not the site being released) (the id is recorded with each release; the id from an older note, `199eed0b...`, is NOT verified; use the checked ids in the rollback line above), "Rollback to this deployment". Secrets and the database are unaffected (the new tables are harmless to the old site).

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
