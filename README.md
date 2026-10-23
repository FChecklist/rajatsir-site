# rajatsir.com, rebuilt

"Student Success Workshop by Rajat Sir": a React 19 + TypeScript + Vite installable PWA. Every page is pre-rendered to static HTML for SEO. The contact and appointment forms post to a Cloudflare Pages Function that stores to D1 and e-mails the owner through Resend (Turnstile, honeypot and rate limits protect it).

Local only for now. Nothing is deployed. See `docs/DEPLOY-RUNBOOK.md`.

## Run it
```
bun install
bun run build                 # client + SSR bundle + pre-render to dist/
copy .dev.vars.example .dev.vars
bun run db:migrate:local      # local D1 (wrangler 3 at C:\ct\tools\wrangler3)
bun run preview               # http://127.0.0.1:8788  (static pages + real Function + local D1)
bun run dev                   # Vite dev server for pure front-end work (no /api)
```
Locally, mail goes to the `outbox_emails` table instead of Resend: `wrangler d1 execute rajatsir-site --local --command "SELECT * FROM outbox_emails"`.

## Test it
```
bun test                      # Functions, validation, redirects, and the built dist/ (build first)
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
| `docs/` | PARITY, CHECKLIST, PERF, SECURITY, PRIVACY, DEPLOY-RUNBOOK, DECISIONS |

The legacy mirror (`C:\ct\legacy-mirror`) is read-only source material and is not in this repo.
