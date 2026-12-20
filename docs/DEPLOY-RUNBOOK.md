# Deploy runbook


Today (1 Dec 2026) `https://www.rajatsir.com` and `https://rajatsir.com` were only a 301 redirect to `https://startup.rajatsir.com` (checked 1 Dec 2026). The canonical origin is `https://startup.rajatsir.com` (CHANGELOG 1.4.4; `startupcoach.rajatsir.com` answers with a 301 to it in 1.4.5). Payments are closed (checkout answers 410 since 10 Dec 2026), so no pay-frame allow-list is needed.

## Where things are
- Live project: Cloudflare Pages `rajat-agarwal-startup-coach`. **Rollback target for the 1.4.2 deploy: deployment `97ca550b` (version 1.4.1, the deployment before 1.4.2; Pages Functions working; checked with `wrangler pages deployment list`). Earlier: `ca7eb05f` (1.4.0 from commit e9a0fa1). Do not roll back to `4ec6c6f2` (no Pages Functions).**
- Database: D1 `rajat-startup-coach-ledger` (id in `wrangler.toml`). The tables are created automatically on first use by `functions/_lib/schema.ts` (the API token on this laptop has no D1 rights, so migrations cannot be run from here). Tables created this way include `call_bookings`, `enquiries`, `rate_hits`, `outbox_emails`, `email_login` and `email_login_log`. The migration files in `migrations/` are kept for reference.
- Proof Forge: its own project `proof-forge`. This site is not connected to it: it sends no Proof Forge access link, and there is no `APP_URL` setting in this code (round 15 removed the old statement).

## Done (for the record)
1. Free Turnstile widget `rajatsir-one-page` created for rajatsir.com, www.rajatsir.com and the pages.dev address. Its site key is baked into the build (`VITE_TURNSTILE_SITEKEY`); its secret is a Pages secret.
2. Pages secrets: `TURNSTILE_SECRET`, `AUTH_SECRET`, `IP_SALT_SECRET` (all three names were seen present with `wrangler pages secret list`, 12 Dec 2026; values never printed). All 8 existing secrets (Razorpay keys, webhook secret, Resend, ledger key, access secret, central payment key, owner e-mail) were checked present afterwards.
3. `VITE_TURNSTILE_SITEKEY=<site key> bun run build`, all tests green, then `wrangler pages deploy dist --project-name rajat-agarwal-startup-coach --branch main`.
4. Live checks: pages, redirects, headers, `/api/auth/start` with a bad bot token = 403, `/api/checkout` without a verified e-mail = 401, owner ledger without key = 404, all five in-page anchors land under the header (`docs/evidence/live-http-check.txt`, `live-check.mjs.txt`).

## 4b. Steps for v1.4.0 (owner or BOSS, before and at deploy)
1. **Booking e-mail sender.** In the Cloudflare dashboard (Email, Email Sending) onboard `rajatsir.com` for sending and add the DNS records it asks for. The sender is `booking@rajatsir.com`. Replies go to the owner mailbox (`BOOKING_OWNER` in `functions/_lib/cf-mail.ts`) through the Reply-To header.
2. **Pages secrets** on project `rajat-agarwal-startup-coach` (names only here, values never in git): `CLOUDFLARE_EMAIL_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
3. **The switch.** Set `BOOKING_MAIL_LIVE` to exactly `1` only at deploy time. Any other value, or unset, means no booking e-mail is sent and the page does not say a confirmation is on its way.
4. **After deploy:** make one real test booking and check that the booker gets the confirmation, the owner mailbox (`BOOKING_OWNER` in `functions/_lib/cf-mail.ts`) gets the alert, and a reply to the booker's mail reaches that mailbox.
5. **Retention job (owner runs it).** The periods in the Privacy Notice are kept only if the owner deletes the rows. The owner calls `POST /api/owner/retention` with the header `Authorization: Bearer <OWNER_LEDGER_KEY>`; without `?apply=1` it only counts, and it deletes only when the call has `?apply=1` **and** the secret `RETENTION_LIVE` is `1`. It is **not scheduled**. Until it is verified and scheduled, the owner deletes rows by hand.
6. **Checkout is closed (owner decision, 10 Dec 2026).** `/api/checkout` answers 410 whatever `PAYMENT_LIVE` is set to, so no order can be opened from this site. `PAYMENT_LIVE` no longer has any effect. Payments go only through IT Services by Rajat Agarwal.
7. **Deploy-time edit to `public/version.json` (owner or BOSS, exact).** Set `"released"` to the deploy date (`YYYY-MM-DD`) and replace `"status"` with the deployed text. If this is missed, the live footer keeps saying "not yet deployed". Not done by this branch.
8. **Sign-in sender.** Set `MAIL_FROM` to a verified rajatsir.com sender. The code default is still `coaching@veridian-aios.com`. Name only here; the value is set in Cloudflare.

## 6. First live sign-in (owner, 2 minutes, normal browser)
Open the page, type your e-mail in the e-mail box of the booking page, and press "E-mail me the code". Check: the e-mail arrives with a 6-digit code and a sign-in link. Entering the code signs you in. Opening the link shows a Confirm sign-in button, and pressing that button signs you in. If you press the button in the same browser you use for the booking page, the page then shows "E-mail verified" with your address (`src/components/VerifyEmail.tsx:126`). If the button is pressed in another browser or on another device, only that browser is signed in and this page does not change. Payments are closed, so there is no payment step. Whether Cloudflare Turnstile accepts an automated browser is not verified here, so the live check is manual. The browser spec in `e2e/smoke.spec.ts` is stale for 1.4.6 and is not run in CI (CHANGELOG, "Not in this release"), so it is not evidence that this flow works. If the code e-mail does not arrive, check Resend's dashboard and that the sender (the code default `coaching@veridian-aios.com`, or `MAIL_FROM` if set) is still a verified sender.

## 6a. Legal drafts and contact details (not served)
The Terms, the Privacy Notice and the Legal Position are drafts in `legal/`. They have no route, are not built, and are not in the sitemap or in `public/llms.txt`. They await owner and lawyer approval. Publishing them needs that approval first, then a route in `src/routes.tsx`. The owner's contact details are not published either: the pages say "Contact details: owner to approve." until the owner approves a public contact channel (`CONTACT_NOTE` in `src/content/site.ts`).

## 6b. Round 20: settings and deploy blockers
- Owner mailbox: set the setting `OWNER_EMAIL` (name only in this repository). Until it is set, no enquiry alert and no booking alert is sent.
- Sender: set `MAIL_FROM` to a verified sender. There is no default. Until it is set, no sign-in mail is sent.
- Do not deploy this branch until the owner and a lawyer approve the privacy notice, the "18 or older" tick text and the purpose text. The booking form (`src/components/CallBooking.tsx`) collects name, mobile, e-mail, the day, the slot and the project line, and stores an IP hash and the time the server received the request. No privacy notice is linked from it.
- The /api/enquiry endpoint is in the build. No page mounts the enquiry form.

## 7. Real payment test: do not run (payments closed)
Payments are closed: `/api/checkout`, `/api/verify` and `/api/webhook` answer 410 and no payment can be opened from this site. There is no payment test link in the site. Do not run a payment test on the live site.

## 5. DNS cutover (owner step; not checked in this release)
(Not verified against code in this repository.)
The DNS host and zone for rajatsir.com are not checked in this release (owner to confirm). Pick one:
- **Recommended:** add the zone `rajatsir.com` to Cloudflare (free), copy every existing record first (**especially MX/TXT for e-mail**), then change the nameservers at the current DNS host to the two Cloudflare gives you. Then in the Pages project, Custom domains: add `rajatsir.com` and `www.rajatsir.com` (Cloudflare creates the records). Add `app.rajatsir.com` to the `proof-forge` project the same way.
- Or keep the current DNS host DNS: CNAME `www` to `rajat-agarwal-startup-coach.pages.dev` and forward the bare domain to `www` (the current DNS host cannot CNAME the apex).
Payments are closed, so no pay-frame allow-list step is needed.
After cutover: submit `https://startup.rajatsir.com/sitemap.xml` in Google Search Console (the site's canonical origin); keep the current DNS host hosting untouched for a week as a rollback; check `/about-rajatsir.php` redirects to `/#about`.

## Rollback
(Not verified against code in this repository.)
Pages project, Deployments, open the rollback target for the deploy in question (for the 1.4.2 deploy: `97ca550b`, version 1.4.1), then "Rollback to this deployment". Older deployments: `ca7eb05f` (1.4.0 from commit e9a0fa1), `b7ce5d11` (1.3.x era, commit 067ecc4, live 11 Dec 2026). Never `4ec6c6f2` (no Pages Functions). Secrets and the database are unaffected (the new tables are harmless to the old site).

## Handling a data request (DPDP)
In the Cloudflare dashboard, D1, `rajat-startup-coach-ledger`, Console: `SELECT * FROM enquiries WHERE email = 'x@y.z'` (export), `DELETE FROM enquiries WHERE email = 'x@y.z'` (erase), same for `email_login`. Booking records (1st discussion): `SELECT * FROM call_bookings WHERE email = 'x@y.z'` (export), `DELETE FROM call_bookings WHERE email = 'x@y.z'` (erase). Paid rows are billing records and are kept as the Privacy Notice says. Enquiries older than 18 months are deleted only when the owner runs the retention route with `?apply=1` and `RETENTION_LIVE=1` (not scheduled).

## Local run
```
copy .dev.vars.example .dev.vars
bun install
bun run build:local
node C:\ct\tools\wrangler3\node_modules\wrangler\bin\wrangler.js d1 migrations apply rajat-startup-coach-ledger --local
node C:\ct\tools\wrangler3\node_modules\wrangler\bin\wrangler.js pages dev dist --port 8788 --local
```
(Since v1.3.0 a plain `bun run build` stops when `VITE_TURNSTILE_SITEKEY` is empty. For local runs use `bun run build:local`, which sets `ALLOW_TEST_SITEKEY=1`. Build **without** the key for local runs: the default is Cloudflare's always-pass test key. With the real key the widget refuses localhost.)
