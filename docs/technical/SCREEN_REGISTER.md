# Screen register: Rajat Sir Startup Coach (P09), version 1.4.1

**Standard:** UNIVERSAL_SOFTWARE_BLUEPRINT.md sections 3 and 4 (C13). Template: `templates/SCREEN_REGISTER_TEMPLATE.md` (ops-register).
**Where this file lives:** `docs/technical/SCREEN_REGISTER.md`.
**Date of last check:** 12 Dec 2026 (browser check of the booking area on 1.4.1; other screens checked by HTTP 200 only).

Routes are in `src/routes.tsx`. Every page uses the same layout (`src/components/Layout.tsx`).

| Screen ID | Screen name | URL or route | Who can see it | Purpose | Components used | Inputs | Outputs and actions | Business rule IDs | Test IDs | Viewport check |
|---|---|---|---|---|---|---|---|---|---|---|
| SCR-001 | Home (with programme, booking area, enquiry) | `/` and `/#book` | Everyone | Explain the 1st discussion and let a visitor book it | C12, C13, C14, C15 | none on load | links; booking area (see SCR-002) | UNKNOWN | tests/v140.test.ts, tests/llms.test.ts | UNKNOWN (mobile check owner item B-14) |
| SCR-002 | Booking area (calendar, verify e-mail, details) | `/#book` (island `call`) | Everyone sees it; booking needs a verified e-mail | Choose a slot and send the request | C03, C12, C14, C15 | day, slot, name, mobile, e-mail, purpose, e-mail code | verify step (Turnstile); booking answer | UNKNOWN | tests/booking.test.ts, tests/auth.test.ts | UNKNOWN |
| SCR-003 | Pricing (REMOVED 14 Dec 2026: no product, no price; `/pricing` answers 404) | - | - | - | - | - | - | - | tests/v140.test.ts | - |
| SCR-004 | Terms (removed in 1.4.5.1: not served, the draft is in `legal/`) | `/terms` (not in the route table since 1.4.5.1) | Everyone | Terms of the 1st discussion | C08, C13 | none | links | UNKNOWN | tests/v140.test.ts | UNKNOWN |
| SCR-005 | Legal position (removed in 1.4.5.1: not served, the draft is in `legal/`) | `/legal-position` (not in the route table since 1.4.5.1) | Everyone | Legal position text | C08, C13 | none | links | UNKNOWN | tests/v140.test.ts | UNKNOWN |
| SCR-006 | Privacy notice (removed in 1.4.5.1: not served, the draft is in `legal/`) | `/privacy` (not in the route table since 1.4.5.1) | Everyone | Privacy notice | C07, C08, C13 | none | links | UNKNOWN | tests/v140.test.ts | UNKNOWN |
| SCR-007 | Thank you | `/thank-you` | Everyone | Shown after an action | C13 | none | links | none | none | UNKNOWN |
| SCR-008 | Offline page | `/offline` | Everyone (offline) | Shown when the network is off | C13 | none | none | none | none | UNKNOWN |
| SCR-009 | Not found | `/404` and any unknown path | Everyone | Not found page | C13 | none | links | none | tests/redirects.test.ts | UNKNOWN |
| SCR-010 | Owner tools | none (API only, see COMPONENT_WIRING_MAP section 4) | Owner key holder only | Retention and ledger summary | C07, C10 | owner key (header) | JSON answers | UNKNOWN | test/retention.test.js | not a screen |

## Checks on every screen

| Check | Result (PASS, FAIL, UNKNOWN) | Evidence |
|---|---|---|
| Page loads with no console error | FAIL (one blocked message: Cloudflare Web Analytics beacon, CSP) | Browser check 12 Dec 2026; owner item B-13 |
| Required fields show an error message when empty | UNKNOWN (server returns field errors 422; not checked on screen) | functions/_lib/booking.ts; owner item B-14 |
| Role-limited screen refuses a user without the role | PASS in code (booking answers 401 without a verified e-mail), UNKNOWN live | functions/_lib/booking.ts; tests/booking.test.ts |
| Works on mobile width and desktop width | UNKNOWN (desktop checked in browser 12 Dec 2026; mobile is owner item B-14) | browser check |
| Every button or link goes to a real route | PASS on 12 Dec 2026 for the links in the live home page (`/terms`, `/privacy`, `/legal-position` returned 200 at that check; those three routes were removed in 1.4.5.1, so this row is history only; `/pricing` was removed on 14 Dec 2026 and answers 404) | curl, 12 Dec 2026 |

## Notes

- SCR-002: calendar loads (31 days); verify step loads Turnstile after a click; nothing was submitted (12 Dec 2026, see CURRENT_STATUS in ops-register).
- SCR-001: home page footer shows "Version 1.4.1, released 12 Dec 2026" (12 Dec 2026).
