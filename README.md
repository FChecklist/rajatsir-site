# rajatsir.com: one page for Startup Coach and the Student Success Workshop

One installable React 19 + TypeScript + Vite page (pre-rendered to static HTML) for Rajat Sir's startup coaching: a marketing page with no login and no forms (owner, 2 Jan 2027); founders ask for the call by e-mail, and `/api/auth/*`, `/api/booking` and `/api/enquiry` answer 410. No product, no price and no payment on this site; the payment routes answer 410. Cloudflare Pages Functions + D1; Resend for e-mail; Turnstile bot check.

**Live:** https://startup.rajatsir.com (Cloudflare Pages project `rajat-agarwal-startup-coach`). See `docs/DEPLOY-RUNBOOK.md`.

## Run it
```
bun install
bun run build:local           # local client + SSR bundle + pre-render to dist/ (deploy build: docs/DEPLOY-RUNBOOK.md)
copy .dev.vars.example .dev.vars
bun run db:migrate:local      # local D1 (wrangler 3 at C:\ct\tools\wrangler3)
bun run preview               # http://127.0.0.1:8788  (static pages + real Function + local D1)
bun run dev                   # Vite dev server for pure front-end work (no /api)
```
Locally, mail goes to the `outbox_emails` table instead of Resend: `wrangler d1 execute rajat-startup-coach-ledger --local --command "SELECT * FROM outbox_emails"`.

## Test it
```
bun test test tests           # closed payment routes (410), sign-in, booking, enquiry, validation, redirects, built dist/ (build first)
node scripts/mutation-check.mjs # seen-to-fail check: breaks 19 behaviours on purpose, expects a failing test for each
bunx playwright test -c playwright.forms.config.ts  # contact button, no forms, in Chrome (build first; also runs in CI; sends nothing)
bun run e2e                   # one Playwright smoke + axe (needs `bun run preview` running; heavy)
node scripts/lighthouse.mjs   # mobile Lighthouse on the home page (heavy)
```
Heavy runs follow `C:\ct\HEAVY_JOB_PROTOCOL.md`: take `C:/ct/heavy.lock`, only with free RAM above 1.2 GB.

## Layout
| Path | What |
|---|---|
| `src/pages`, `src/components`, `src/content/site.ts` | The pages; every fact from the original lives in `site.ts` or the page files |
| `functions/api/owner/bookings.js` | Owner-key-only list of coming bookings (`GET /api/owner/bookings`) |
| `src/shared/enquiry.ts` | Validation shared by the browser and the Function |
| `functions/api/enquiry.ts`, `functions/_lib/*` | The only server code |
| `migrations/` | D1 schema |
| `public/_redirects`, `public/_headers` | Old URL map and security headers |
| `scripts/make-images.mjs` | Original images to AVIF/WebP (output committed in `public/img`) |
| `scripts/prerender.mjs` | Static HTML generation |
| `legal/` | Draft legal texts: not approved and not served (see `legal/README.md`) |
| `.github/workflows/ci.yml` | CI: typecheck, local build, tests; optional master comparison and mutation checks (dispatch) |
| `docs/` | PARITY, CHECKLIST, PERF, SECURITY, PRIVACY, DEPLOY-RUNBOOK, DECISIONS |
| `docs/technical/` | COMPONENT_REGISTER, COMPONENT_WIRING_MAP, FILE_PATH_REGISTER, SCREEN_REGISTER |
| `docs/quality/` | REQUIREMENT_TRACEABILITY_MATRIX, SCAN-1.4.1 |
| `docs/TESTING-HISTORY.md` | Testing history, 18 Oct to 17 Dec 2026 |

The legacy mirror (`C:\ct\legacy-mirror`) is read-only source material and is not in this repo.
