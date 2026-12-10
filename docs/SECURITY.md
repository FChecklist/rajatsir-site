# Security

Scope: a static one-page site plus these Functions: `POST /api/auth/start`, `POST /api/auth/verify`, `GET /api/auth/link`, `GET /api/auth/me`, `POST /api/auth/logout`, `POST /api/enquiry`, and the unchanged Coach payment functions (`/api/checkout`, `/api/verify`, `/api/webhook`, `/api/owner/*`).

## Threats and mitigations
| Threat | Mitigation | Proof |
|---|---|---|
| Fake or mistyped e-mail on a booking or enquiry | NOT YET IN PLACE (audit B, 10 Dec 2026): booking has no verified-e-mail session and no bot check, and the booking form sends no Turnstile token. Enquiry has no verified-e-mail check either. Keep `BOOKING_MAIL_LIVE` unset until fixed. Checkout does require a verified sign-in (`functions/api/checkout.js`). |
| Guessing the 6-digit code (1,000,000 combinations) | Policy not entropy: bound to one e-mail and one purpose, expires in 15 min, single use, 5 wrong tries lock it for 15 min, only an HMAC is stored, constant-time compare, new request replaces the old code | passcode and sign-in tests; mutations "never expires / replayed / no lockout / hash unbound" caught |
| Sign-in link abuse | 24-byte random token, stored hashed, expires with the code, single use (also burns the code), `next` limited to three section names (no open redirect) | link tests; mutations "reusable" and "redirects anywhere" caught |
| Mail bombing through "E-mail me the code" | Turnstile (fails closed), honeypot, 3 per e-mail, 10 per IP-hash and 300 overall per hour | start tests |
| Forged or stolen session | HMAC-signed cookie (`AUTH_SECRET`), HttpOnly, SameSite=Lax, Secure on https, 400-day life renewed on use; wrong secret, tampered or expired cookie rejected | session tests; mutations "signature not checked / expiry ignored" caught |
| Raw IP exposure | Never stored or logged: daily-rotating salted HMAC only (rate limits and audit) | tests: IP hash stable in a day, rotates next day, raw IP absent from every column |
| Mail header injection / HTML in mail | Subject has newlines stripped; all mail is plain text | tests; mutations caught |
| Payment tampering | Unchanged Coach logic: price set on the server, Razorpay HMAC checked, amount/status re-read from Razorpay, once-only confirmation mail, ledgers A/B/C | the 94 Coach tests, all pass |
| Clickjacking, sniffing, third-party script | `_headers`: CSP (scripts only from this site + Cloudflare Turnstile; the only frame allowed is the IT Services pay frame), `X-Frame-Options: DENY`, `nosniff`, strict referrer, restrictive Permissions-Policy. Inline CSS allowed by exact hash, no `unsafe-inline` | `tests/dist.test.ts` forbids trackers/libraries; CSP built by `scripts/prerender.mjs` |
| Pressing a form before its code has loaded | A submit guard stops a native submit (which would put details in the address bar) until the form is live | e2e |
| Secret leakage | No secrets in git. Production secrets via `wrangler pages secret put`. `.dev.vars` is git-ignored | `.gitignore`, runbook |

## Not covered (be aware)
- **Sign-in link on another device:** the link works in any browser (so a code request can be finished on a phone). Anyone who is given someone else's live link (not just the code) within 15 minutes could sign in as that address. Binding the link to the requesting browser would remove this and break the phone case; left as is, short expiry is the control.
- Rate limits are per IP-hash; many IPs can send more. Global per-hour caps and Turnstile bound it.
- Turnstile, Cloudflare, Resend and Razorpay are third parties that see data in transit (named in the Privacy Notice).
- The Rs 1 "Test a payment" link and the real Razorpay payment were **not** exercised end to end by this session (card/UPI entry is owner-only); payment code is tested with a stand-in for Razorpay.
- Local D1 is SQLite emulation; production D1 is SQLite-compatible, not byte-identical.
- No automated dependency scanning is configured.
