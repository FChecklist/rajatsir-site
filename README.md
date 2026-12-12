# rajatsir.com: one page for Startup Coach and the Student Success Workshop

One installable React 19 + TypeScript + Vite page (pre-rendered to static HTML) with: the 12-step Startup Coach programme and its booking/payment (Razorpay through IT Services by Rajat Agarwal), the Student Success Workshop for colleges with enquiry/appointment forms, and e-mail sign-in (6-digit code or sign-in link). Cloudflare Pages Functions + D1; Resend for e-mail; Turnstile bot check.

**Deployed (pages.dev only; DNS not switched):** https://rajat-agarwal-startup-coach.pages.dev . See `docs/DEPLOY-RUNBOOK.md`.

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
bun test test tests           # Coach payment tests + sign-in, enquiry, validation, redirects, built dist/ (build first)
node scripts/mutation-check.mjs # seen-to-fail check: breaks 20 behaviours on purpose, expects a failing test for each
bun run e2e                   # one Playwright smoke + axe (needs `bun run preview` running; heavy)
node scripts/lighthouse.mjs   # mobile Lighthouse on 6 pages (heavy)
```
Heavy runs follow `C:\ct\HEAVY_JOB_PROTOCOL.md`: take `C:/ct/heavy.lock`, only with free RAM above 1.2 GB.

## Layout
| Path | What |
|---|---|
| `src/pages`, `src/components`, `src/content/site.ts` | The pages; every fact from the original lives in `site.ts` or the page files |
| `src/shared/enquiry.ts` | Validation shared by the browser and the Function |
| `functions/api/enquiry.ts`, `functions/_lib/*` | The only server code |
| `migrations/` | D1 schema |
| `public/_redirects`, `public/_headers` | Old URL map and security headers |
| `scripts/make-images.mjs` | Original images to AVIF/WebP (output committed in `public/img`) |
| `scripts/prerender.mjs` | Static HTML generation |
| `docs/` | PARITY, CHECKLIST, PERF, SECURITY, PRIVACY, DEPLOY-RUNBOOK, DECISIONS, SUPPORT (draft), USER_GUIDE (draft) |
| `docs/technical/` | COMPONENT_REGISTER, COMPONENT_WIRING_MAP, FILE_PATH_REGISTER, SCREEN_REGISTER |
| `docs/quality/` | REQUIREMENT_TRACEABILITY_MATRIX, SCAN-1.4.1 |

The legacy mirror (`C:\ct\legacy-mirror`) is read-only source material and is not in this repo.
