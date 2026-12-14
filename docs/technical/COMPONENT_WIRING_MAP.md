# Component wiring map: Rajat Sir Startup Coach (P09), version 1.4.1

**Standard:** UNIVERSAL_SOFTWARE_BLUEPRINT.md section 3 (C18). Template: `templates/WIRING_MAP_TEMPLATE.md` (ops-register).
**Date of last check:** 12 Dec 2026, code at commit bfca2fb (patch 1.4.1).
**Components used:** see [COMPONENT_REGISTER.md](COMPONENT_REGISTER.md) (C09, C12, C15, C16). File paths: [FILE_PATH_REGISTER.md](FILE_PATH_REGISTER.md).

## 1. The booking chain (the only live write path for a visitor)

Each step names the file that does it. Nothing is copied from the code; the links go to the real files.

| Step | What happens | Where (real file) | Calls next | Writes | Failure answer |
|---|---|---|---|---|---|
| 1. Form | Visitor sees the calendar (32 days) and fills name, mobile, e-mail, purpose | `src/islands.tsx` maps the `call` island to `src/components/CallBooking.tsx` (the calendar and the form; the old booking island is removed); slot rules in `src/shared/booking.ts` | step 2 (verify step) | nothing | form messages |
| 2. Calendar data | Page reads the free slots | `functions/api/booking.ts` (GET) → `handleAvailability` in `functions/_lib/booking.ts` | none | nothing (read only) | HTTP error shows "calendar could not be loaded" |
| 3. Turnstile | Visitor's e-mail step loads the Turnstile widget (interaction-only) with the public site key | `src/components/VerifyEmail.tsx` calls `loadTurnstile()` in `src/lib/turnstile.ts`; key from `VITE_TURNSTILE_SITEKEY` at build time | step 4 with the token | nothing | widget error shows in the form |
| 4. E-mail code request | Server checks the Turnstile token, limits per e-mail and per IP, makes a 6-digit code and a link, hashes both | `functions/api/auth/start.ts` → `handleStart` in `functions/_lib/auth.ts`; Turnstile check in `functions/_lib/security.ts` (`verifyTurnstile`); code in `functions/_lib/passcode.ts` | step 5 (mail) | `email_login` (hashes only), `email_login_log` | 403 bot check, 429 limits, 502 mail failed |
| 5. Sign-in mail | Code and link sent to the visitor | `sendMail` in `functions/_lib/mail.ts` (Resend, secret `RESEND_API_KEY`). Sender default is `coaching@veridian-aios.com` unless `MAIL_FROM` is set (see BLOCKERS B-15). | visitor types the code | `email_login_log` (`issued:<result>`) | 502 `mail_failed` |
| 6. Code check | Visitor types the code (or uses the link); server checks hash, expiry, tries, lock | `functions/api/auth/verify.ts` → `handleVerify`; link: `functions/api/auth/link.ts` → `handleLink` | step 7 | `email_login` (used time), `email_login_log` (`success`) | 401 wrong code, lock after 5 tries |
| 7. Session | A signed cookie (400 days, renewed) proves the e-mail | `functions/_lib/session.ts` (`mintSession`, `cookieHeader`, `sessionMatches`); cookie name `rs_session` | step 8 | cookie only | `GET /api/auth/me` returns the e-mail or nothing |
| 8. Server checks | Booking request: type, size, JSON, honeypot, field rules, session matches the e-mail, per-IP and per-day limits | `functions/_lib/booking.ts` → `handleBooking`; limits constants `BOOKINGS_PER_IP_PER_HOUR` (3) and `BOOKINGS_PER_DAY_GLOBAL` (100) | step 9 | `rate_hits` (limit counters) | 415, 413, 400, 422, 401, 429, 500 |
| 9. Store | One row per slot; a second booking for the same slot is refused | `functions/_lib/booking.ts` (`INSERT INTO call_bookings`); table in `migrations/0006_call_bookings.sql` | step 10 (if switched on) | `call_bookings` | 409 slot taken |
| 10. Mail (switch) | Booker confirmation and owner alert, only if the secret `BOOKING_MAIL_LIVE` is exactly `1` | `sendBookingMails` in `functions/_lib/booking.ts`; sender `functions/_lib/cf-mail.ts` (`sendCloudflareMail`, Cloudflare Email, secrets `CLOUDFLARE_EMAIL_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) | step 11 | `outbox_emails` | mail not sent; the page still says the booking is saved |
| 11. Answer | `{ ok: true, ref, date, slot, mailed }` | `functions/_lib/booking.ts` | visitor | nothing | — |

**Current state (12 Dec 2026):** steps 1 to 9 live (checked: calendar 200, verify step loads Turnstile, nothing submitted). Step 10 is OFF (`BOOKING_MAIL_LIVE` not set): `mailed` is false for every booking. Step 5 is live (sign-in mail through Resend).

## 2. Audit trail

| Record | Where | Holds personal data? |
|---|---|---|
| Sign-in events | `email_login_log` (e-mail as hash, IP as hash, event text) | hashes only |
| Mail sent | `outbox_emails` (recipient, subject, body) | yes: the mail text (only when mail is on, or the Resend path is not used) |
| Bookings | `call_bookings` | yes: name, mobile, e-mail, purpose |
| Server logs | none: `functions/` has no `console.` calls (scan in `docs/quality/SCAN-1.4.1.md`) | — |
| Release and audit history | ops-register `releases.csv`, `audits.csv` | no |

**Gap:** there is no separate booking audit log; the booking row itself is the record. Owner decision needed (B-5 in ops-register P09 BLOCKERS).

## 3. Payment links (closed for release 1)

No payment step exists in the chain. `/api/checkout`, `/api/verify` and `/api/webhook` answer 410 (`functions/api/checkout.js`, `functions/api/verify.js`, `functions/api/webhook.js`). Payment code kept in git history at e9a0fa1 is not called from any route.

## 4. Owner-only routes (not in the visitor chain)

- `functions/api/owner/retention.js` (POST) and `functions/api/owner/ledger.js` (GET): need the owner key (`OWNER_LEDGER_KEY`, header `Authorization: Bearer ...`). Retention deletes only with `RETENTION_LIVE=1` and `?apply=1` (job off).
