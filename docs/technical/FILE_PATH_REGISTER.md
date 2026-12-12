# File path register: Rajat Sir Startup Coach (P09), version 1.4.1

**Standard:** UNIVERSAL_SOFTWARE_BLUEPRINT.md section 3 (C19). Template: `templates/FILE_PATH_REGISTER_TEMPLATE.md` (ops-register).
**Date of last check:** 12 Dec 2026, code at commit bfca2fb. Paths are relative to the repository root. Only real files are listed.

| Path | Kind | Component (see COMPONENT_REGISTER) | Purpose |
|---|---|---|---|
| `package.json` | config | C23 | version 1.4.1 and scripts (build, typecheck, test) |
| `public/version.json` | data | C23 | live version, release date, status text (footer reads it) |
| `CHANGELOG.md` | doc | C23, C24 | newest-first release history |
| `docs/CHANGELOG.md` | doc | C23 | detailed history |
| `docs/KNOWLEDGE.md` | doc | C01, C04 | product facts and booking rules |
| `docs/DEPLOY-RUNBOOK.md` | doc | C23 | deploy, rollback and owner steps |
| `docs/DECISIONS.md` | doc | C24 | decisions list |
| `docs/PRIVACY.md` | doc | C07 | privacy notice |
| `docs/SECURITY.md` | doc | C03, C15 | security notes |
| `docs/quality/SCAN-1.4.1.md` | doc | C22 | personal-data and secret scan, 1.4.1 |
| `docs/technical/COMPONENT_REGISTER.md` | doc | C17 | this component register |
| `docs/technical/COMPONENT_WIRING_MAP.md` | doc | C18 | booking chain wiring |
| `docs/technical/FILE_PATH_REGISTER.md` | doc | C19 | this file |
| `docs/technical/SCREEN_REGISTER.md` | doc | C13 | pages and screens |
| `docs/quality/REQUIREMENT_TRACEABILITY_MATRIX.md` | doc | C21 | requirement to component to test |
| `wrangler.toml` | config | C06, C23 | Pages project settings and D1 binding DB |
| `.github/workflows/p09-build.yml` | config | C20 | CI: install, typecheck, build with public site key, tests, dist push |
| `src/routes.tsx` | source | C13 | page routes |
| `src/App.tsx`, `src/main.tsx`, `src/entry-server.tsx` | source | C13 | app entry (browser and prerender) |
| `src/islands.tsx` | source | C12 | maps island names to components (booking, call, enquiry) |
| `src/components/BookingForm.tsx` | source | C12, C14 | booking form |
| `src/components/CallBooking.tsx` | source | C12, C14 | calendar and slot choice |
| `src/components/VerifyEmail.tsx` | source | C03, C15 | e-mail code step (Turnstile, sign-in) |
| `src/components/EnquiryForm.tsx`, `src/components/EnquiryTabs.tsx` | source | C14 | enquiry form |
| `src/components/Layout.tsx` | source | C13 | footer with version |
| `src/lib/turnstile.ts` | source | C15 | loads Turnstile with `VITE_TURNSTILE_SITEKEY` |
| `src/lib/session.ts`, `src/lib/payframe.ts` | source | C03, C15 | client session helper; payment frame helper (not used on live pages) |
| `src/shared/booking.ts` | source | C04, C14 | slot rules and booking input checks (shared with server) |
| `src/shared/enquiry.ts` | source | C14 | enquiry input checks |
| `src/content/site.ts` | source | C08 | site text and origin |
| `src/content/images.gen.ts` | source | C08 | image list |
| `src/styles.css` | source | C13 | styles |
| `functions/api/booking.ts` | function | C15 | `/api/booking` GET and POST |
| `functions/_lib/booking.ts` | function | C09, C11, C16 | booking handler and booking mail |
| `functions/api/auth/start.ts` | function | C15 | `/api/auth/start` (Turnstile, e-mail code) |
| `functions/api/auth/verify.ts` | function | C15 | `/api/auth/verify` (code check) |
| `functions/api/auth/link.ts` | function | C15 | `/api/auth/link` (sign-in link) |
| `functions/api/auth/me.ts` | function | C03, C15 | `/api/auth/me` |
| `functions/api/auth/logout.ts` | function | C03, C15 | `/api/auth/logout` |
| `functions/_lib/auth.ts` | function | C03, C15 | sign-in logic and limits |
| `functions/_lib/passcode.ts` | function | C03 | code and token make, hash, compare |
| `functions/_lib/session.ts` | function | C03 | session cookie |
| `functions/_lib/security.ts` | function | C15, C22 | Turnstile check and IP hash |
| `functions/_lib/mail.ts` | function | C16 | `sendMail` (Resend; sign-in code and enquiry mail) |
| `functions/_lib/cf-mail.ts` | function | C16 | booking mail through Cloudflare Email (switch) |
| `functions/_lib/enquiry.ts` | function | C14 | enquiry handler |
| `functions/api/enquiry.ts` | function | C15 | `/api/enquiry` |
| `functions/_lib/db.ts` | function | C05 | database helpers (rate counters, enquiries) |
| `functions/_lib/schema.ts` | function | C05, C06 | creates tables on first use |
| `functions/_lib/env.ts` | function | C15 | names of environment variables used by the code |
| `functions/api/checkout.js` | function | C10 | `/api/checkout` (410, closed) |
| `functions/api/verify.js` | function | C10 | `/api/verify` (410, closed, patch 1.4.1) |
| `functions/api/webhook.js` | function | C10 | `/api/webhook` (410, closed, patch 1.4.1) |
| `functions/api/_consent.js` | function | C07 | consent helper; imported only by the dead `_confirm.js` |
| `functions/api/_limit.js` | function | C15 | checkout hit limits (used by none on the live path) |
| `functions/api/_retention.js` | function | C07 | retention rules |
| `functions/api/owner/retention.js` | function | C07 | owner-only retention route (job off) |
| `functions/api/owner/ledger.js` | function | C10, C15 | owner-only ledger summary route |
| `functions/api/_ledgerc.js` | function | C10 | old payment ledger helpers (no live route calls them after 1.4.1) |
| `functions/api/_confirm.js` | function | C16 | old payment confirmation mail (no live route calls it after 1.4.1) |
| `migrations/0001_ledger_c.sql` | sql | C05 | payment ledger tables (unused for release 1) |
| `migrations/0002_confirmation_mail_claim.sql` | sql | C05 | mail claim table |
| `migrations/0003_consent_and_limits.sql` | sql | C05, C07 | consent and limit tables |
| `migrations/0004_enquiries.sql` | sql | C05 | enquiries table |
| `migrations/0005_email_login.sql` | sql | C05, C03 | sign-in tables |
| `migrations/0006_call_bookings.sql` | sql | C05 | bookings table |
| `tests/auth.test.ts` | test | C03, C20 | sign-in tests |
| `tests/booking.test.ts` | test | C04, C11, C14 | booking tests |
| `tests/payment-switch.test.ts` | test | C10, C20 | 410 for payment routes, no ledger rows |
| `tests/schema.test.ts` | test | C05 | schema tests |
| `tests/enquiry.test.ts` | test | C15 | enquiry tests |
| `tests/v140.test.ts` | test | C08, C13 | wording, footer and legal rules |
| `tests/dist.test.ts`, `tests/llms.test.ts`, `tests/redirects.test.ts`, `tests/validate.test.ts`, `tests/sitekey-guard.test.ts` | test | C08, C20 | build output, llms text, redirects, validation, site key guard |
| `tests/d1-shim.ts` | test | C20 | in-memory database for tests |
| `test/retention.test.js`, `test/auth-helper.js`, `test/d1-sqlite.js` | test | C07, C20 | retention and helper tests |
| `scripts/sitekey-guard.mjs` | script | C15, C20 | refuses a build without a real site key |
| `scripts/prerender.mjs` | script | C13 | writes static pages and sitemap |
| `public/version.json` | data | C23 | see above |
