# Requirement traceability matrix: Rajat Sir Startup Coach (P09), version 1.4.1

**Standard:** UNIVERSAL_SOFTWARE_BLUEPRINT.md sections 2 and 3 (C21). Template: `templates/TRACEABILITY_MATRIX_TEMPLATE.md` (ops-register).
**Where this file lives:** `docs/quality/REQUIREMENT_TRACEABILITY_MATRIX.md`.
**Date of last check:** 12 Dec 2026.
**Source of requirements:** ops-register `pending.csv` rows RS-1 to RS-16 (owner rulings, not copied here). Checklist points: ops-register `checklists/CL-RAJATSIR.csv`.
**Test run reference:** CI run 48946573039 (branch fix/p09-patch-1-4-1, commit bfca2fb): install, typecheck, build, all tests: success. Exact test counts are not in the CI log (ops-register `tests.csv` row). Earlier local run on e9a0fa1: 196 run, 194 pass, 0 fail, 2 skip.

Chain order: requirement > component > rule > source path > database object > API > test > verified result.

| Requirement ID | Requirement (plain English) | Component ID | Business rule ID | Source path | Database object | API or integration | Test case ID | Verified result | Test run reference |
|---|---|---|---|---|---|---|---|---|---|
| RS-1 | One price everywhere: first 30-minute discussion written as ₹1,972 | P09-C08 | UNKNOWN | src/content/site.ts | none | none | tests/v140.test.ts, tests/llms.test.ts | PASS | CI 48946573039 |
| RS-2 | No payment is taken on this site (payment routes closed) | P09-C10 | UNKNOWN | functions/api/checkout.js, verify.js, webhook.js | payment, payment_attempt, payment_refund, webhook_log, event_seen | /api/checkout, /api/verify, /api/webhook (410) | tests/payment-switch.test.ts | PASS | CI 48946573039; live 410 checked 12 Dec 2026 |
| RS-3 | Booking confirmation to the booker and alert to the owner (switch OFF) | P09-C16 | UNKNOWN | functions/_lib/booking.ts (sendBookingMails), functions/_lib/cf-mail.ts | outbox_emails | Cloudflare Email (off) | tests/booking.test.ts | NOT RUN live (switch off); code tested | CI 48946573039 |
| RS-4 | No tick boxes in terms, privacy or legal text | P09-C08 | UNKNOWN | src/content/site.ts, src/pages/Misc.tsx | none | none | tests/v140.test.ts | PASS | CI 48946573039 |
| RS-5 | Booking details deleted 365 days after the call (job off) | P09-C07 | UNKNOWN | functions/api/_retention.js | call_bookings | /api/owner/retention | test/retention.test.js | PASS in tests; job OFF live (owner item B-6) | CI 48946573039 |
| RS-6 | Refund wording matches IT Services (no refund promise here) | P09-C08 | UNKNOWN | UNKNOWN | none | none | UNKNOWN | UNKNOWN | none |
| RS-7 | Home wording: rupee sign, no "we"/"us", focussed | P09-C08 | UNKNOWN | src/content/site.ts, src/pages/HomeSimple.tsx | none | none | tests/v140.test.ts | PASS | CI 48946573039 |
| RS-8 | Pay frame allow-list (IT Services) for the live origin | P09-C15 | UNKNOWN | src/lib/payframe.ts (not used on live pages) | none | IT Services (not called) | none | NOT APPLICABLE for release 1 | none |
| RS-9 | Moneypenny chat not on this site | P09-C13 | UNKNOWN | none | none | none | none | NOT APPLICABLE | none |
| RS-10 | Footer: 44 px links, version shown, grievance mailbox | P09-C13 | UNKNOWN | src/components/Layout.tsx | none | /version.json | tests/v140.test.ts | PASS (footer); 44 px: UNKNOWN | CI 48946573039 |
| RS-11 | Privacy table lists the hashed IP stored with a booking | P09-C07 | UNKNOWN | docs/PRIVACY.md | email_login_log | none | none | FAIL (open): line not added yet | none |
| RS-12 | Version text names the real live deployment | P09-C23 | UNKNOWN | public/version.json | none | /version.json | tests/dist.test.ts | PASS | live GET 12 Dec 2026 |
| RS-13 | No live payment route stays open (checkout, verify, webhook) | P09-C10 | UNKNOWN | functions/api/*.js (three routes) | payment tables | three routes | tests/payment-switch.test.ts | PASS | live POST 410 checked 12 Dec 2026 |
| RS-14 | Live site serves the released version with working booking API | P09-C15 | UNKNOWN | functions/api/booking.ts | call_bookings | /api/booking | tests/booking.test.ts | PASS (live GET 200, calendar renders) | live check 12 Dec 2026 |
| RS-15 | Registry rows match the live site | P09-C23 | UNKNOWN | ops-register VERSIONS.csv | none | none | none | PASS for 1.4.1 (rows merged in ops-register PR 94) | ops-register |
| RS-16 | No browser console error on the live site | P09-C13 | UNKNOWN | none (Cloudflare beacon injected by the platform) | none | none | none | FAIL (beacon blocked by CSP); owner item B-13 | browser check 12 Dec 2026 |

## Coverage summary (filled 12 Dec 2026, release 1.4.1)

| Measure | Count | Date |
|---|---|---|
| Requirements in total | 16 | 12 Dec 2026 |
| Requirements with a component | 16 | 12 Dec 2026 |
| Requirements with a business rule | 0 (rule IDs not assigned) | 12 Dec 2026 |
| Requirements with a test case | 10 | 12 Dec 2026 |
| Requirements with a PASS result | 9 | 12 Dec 2026 |
| Requirements with a FAIL or NOT RUN result | 4 (RS-3 not live, RS-11, RS-16, RS-6 unknown) | 12 Dec 2026 |
