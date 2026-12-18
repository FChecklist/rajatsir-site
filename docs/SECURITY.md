# Security

Scope: a static one-page site plus these Functions: `POST /api/auth/start`, `POST /api/auth/verify`, `GET /api/auth/link`, `POST /api/auth/link` (the Confirm sign-in button), `GET /api/auth/me`, `POST /api/auth/logout`, `POST /api/enquiry`, and the closed payment routes (`/api/checkout`, `/api/verify`, `/api/webhook`), plus the owner routes under `/api/owner/`.

Round 15 (19 Dec 2026): this table was cut to the controls that were re-checked against the code. Each "Proof" column names a file, a test or a header file. Controls that were not re-checked were removed rather than kept on trust.

## Threats and mitigations
| Threat | Mitigation | Proof |
|---|---|---|
| Fake or mistyped e-mail on a booking or enquiry | Booking and enquiry need a verified e-mail session. Booking needs a session that was created after the bot check on the sign-in step. | `functions/_lib/booking.ts`, `functions/_lib/enquiry.ts`; `tests/booking.test.ts`, `tests/enquiry.test.ts` |
| Guessing the 6-digit code | The code is bound to one e-mail address, expires after 15 minutes, works once, and only an HMAC of it is stored. After five wrong tries the code is locked, and the lock is cleared only when a new code is requested. | `functions/_lib/passcode.ts`, `functions/_lib/auth.ts` (verify route); `tests/auth.test.ts` ("expires after 15 minutes", "5 wrong tries lock the code") |
| Sign-in link abuse | The link carries a random token that is stored only as a hash. It works once and expires with the code. `GET` only reads the link; the sign-in happens on the `POST` button, which checks the Origin or Sec-Fetch-Site header and a value set on the confirm page. | `functions/_lib/auth.ts` (link and confirm routes); `tests/auth.test.ts` |
| Mail bombing through "E-mail me the code" | Turnstile check on the start step, plus per-address, per-mailbox and global limits on starts. The Turnstile check gives up after 5 seconds. | `functions/_lib/auth.ts` (start route, global key `auth:all`); `functions/_lib/security.ts:30` (5 s timeout) |
| Forged or stolen session | The sign-in cookie is signed with a server secret, so a changed cookie is rejected. It is not encrypted. | `functions/_lib/session.ts`; `tests/auth.test.ts` |
| Raw IP exposure | The raw connection address is not stored. A salted hash that changes each day is stored instead. | `functions/_lib/security.ts:15-17` (`hashIp`) |
| Clickjacking, sniffing, referrer leaks | Response headers: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, a referrer policy, and a Content-Security-Policy that allows scripts and frames only from this site and Cloudflare Turnstile. | `public/_headers` |
| Payment tampering | The payment routes refuse every request, so no payment can be taken from this site. | `tests/payment-switch.test.ts` |
| Secret leakage | Secret values are not in git. Production secrets are set in Cloudflare by name. `.dev.vars` is git-ignored. | `.gitignore`; `docs/DEPLOY-RUNBOOK.md` |

## Not covered (be aware)
- **Sign-in link on another device:** the link works in any browser, so a code request can be finished on a phone. Anyone who is given someone else's live link within its short life could sign in as that address. Short expiry is the control.
- Rate limits are per connection address (hashed) and per mailbox. Many addresses can together send more than one address can.
- Turnstile, Cloudflare, Resend and Google (the owner's mailbox) are third parties that see data in transit (named in the Privacy Notice).
- Local D1 is an SQLite emulation; production D1 is SQLite-compatible, not byte-identical.
- Known limits of the sign-in and booking limits are listed in `CHANGELOG.md` under "Known limits" (each marked unticketed).
