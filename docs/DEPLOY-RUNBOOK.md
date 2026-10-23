# Deploy runbook (written, NOT executed)

Nothing here has been run. Do it only on the owner's order. Wrangler 3 lives at `C:\ct\tools\wrangler3`; below it is shortened to `wrangler`.

## 0. Before anything
1. Decide the open items in `docs/DECISIONS.md` marked "Yes", especially D-03 (phone), D-05 (bank details), D-06 (owner e-mail), D-04 (analytics).
2. Make sure the free Cloudflare plan is enough: Pages, D1, Turnstile and Resend's free tier are all free at this volume.

## 1. One-time Cloudflare setup
1. `wrangler d1 create rajatsir-site` and put the returned `database_id` into `wrangler.toml`.
2. `wrangler d1 migrations apply rajatsir-site --remote`
3. Turnstile: dashboard, create a widget for `www.rajatsir.com` (and `rajatsir.com`). Keep the **site key** and **secret**.
4. Resend: add and verify the domain `rajatsir.com` (SPF/DKIM DNS records), create an API key.
5. Set secrets (never in git):
   - `wrangler pages secret put TURNSTILE_SECRET --project-name rajatsir-site`
   - `wrangler pages secret put IP_SALT_SECRET --project-name rajatsir-site` (long random string)
   - `wrangler pages secret put RESEND_API_KEY --project-name rajatsir-site`
6. In `wrangler.toml` set `MAIL_MODE` to `live` (or delete it), set `OWNER_EMAIL` and `MAIL_FROM` (an address on the verified domain), and `ENVIRONMENT = "production"`.

## 2. Build and publish
1. Under the heavy lock with free RAM above 1.2 GB: `VITE_TURNSTILE_SITEKEY=<site key> bun run build`
2. `bun test` (all green), then optionally `node scripts/lighthouse.mjs`.
3. `wrangler pages deploy dist --project-name rajatsir-site` (first run creates the project).

## 3. Domain cutover
1. Pages project, Custom domains: add `www.rajatsir.com` and `rajatsir.com` (Cloudflare adds DNS if the zone is on Cloudflare; otherwise the registrar needs a CNAME to `rajatsir-site.pages.dev`).
2. Lower DNS TTL a day before; switch; keep the old BigRock host untouched for a week as rollback.
3. `_redirects` and `_headers` ship inside `dist`.

## 4. Verify after cutover
- `https://www.rajatsir.com/about-rajatsir.php` returns 301 to `/about`; same for every row in `docs/PARITY.md` section 1.
- Submit the contact form and the appointment form once: a row appears (`wrangler d1 execute rajatsir-site --remote --command "SELECT id,kind,email_status,created_at FROM enquiries ORDER BY created_at DESC LIMIT 5"`) and the owner mailbox receives the e-mail (`email_status = sent`).
- Submit 6 times quickly from one network: the sixth is refused (429).
- Google Search Console: add the property and submit `https://www.rajatsir.com/sitemap.xml`.
- Chrome DevTools, Application, Manifest: installable.

## 5. Rollback
Point DNS back to the BigRock host (record kept from step 3.2), or in Pages promote the previous deployment.

## 6. Handling a data request (DPDP)
- Find: `wrangler d1 execute rajatsir-site --remote --command "SELECT * FROM enquiries WHERE email = 'x@y.z'" --json`
- Export: same query, send the JSON to the person.
- Delete: `wrangler d1 execute rajatsir-site --remote --command "DELETE FROM enquiries WHERE email = 'x@y.z'"`
- Automatic deletion after 18 months needs no action.

## 7. Local run (for reference)
```
copy .dev.vars.example .dev.vars
bun install
bun run build
bun run db:migrate:local
bun run preview        # http://127.0.0.1:8788 , real Function + local D1, mail goes to outbox_emails
```
