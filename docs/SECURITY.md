# Security

Scope: a static brochure site plus one write endpoint, `POST /api/enquiry`.

## Threats and mitigations
| Threat | Mitigation | Test |
|---|---|---|
| Bots filling the forms | Cloudflare Turnstile verified server-side (fails closed if the secret or token is missing), hidden honeypot field (bots get a fake success, nothing stored) | `tests/enquiry.test.ts`: failed check, missing token/secret, honeypot |
| Flooding / mail bombing | Fixed-window rate limit in D1: 5 per hour per IP-hash per form, 200 per hour per form overall; `429` with `Retry-After` | rate limit and window-reset tests |
| Raw IP exposure | Never stored or logged. Stored value is a 128-bit prefix of HMAC(daily salt, IP); the salt is HMAC(secret, date) so it rotates daily. Missing secret = error, not an unhashed IP | IP-hash tests, "raw IP not in any column" |
| Mail header injection | Newlines stripped from the subject; the e-mail is plain text only (no HTML part) | header-injection and plain-text tests |
| Stored XSS / HTML in mail | All output is React-escaped; mail has no HTML; CSP forbids inline script | plain-text test; CSP in `public/_headers` |
| SQL injection | Every query uses bound parameters | all handler tests use hostile-looking input paths |
| Oversized or malformed bodies | 20 KB cap, JSON-only, field length caps, control characters stripped | bad-input tests |
| Lost leads when mail fails | Record saved first; `email_status` records `sent`, `stub`, `failed` or `not_configured` so nothing is silently lost | Resend failure and not_configured tests |
| Clickjacking, sniffing, referrer leaks | `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `nosniff`, strict referrer policy, restrictive Permissions-Policy | `public/_headers` |
| Third-party script risk | No third-party scripts except Cloudflare Turnstile, loaded only when a visitor touches a form | `tests/dist.test.ts` forbids trackers and libraries |
| Stale or poisoned service worker | Precache is the shell only; `sw.js` is `no-cache`; update prompt rather than silent swap | build output |
| Secret leakage | No secrets in the repo. `.dev.vars` is git-ignored; production secrets are set with `wrangler pages secret put` | `.gitignore`, `docs/DEPLOY-RUNBOOK.md` |

## Not covered
- **The public bank account number and UPI/PayTM details on `/contact`** are published by owner decision (DECISIONS D-05). Anyone can see them.
- The rate limiter counts per IP-hash; an attacker with many IPs can submit more. The global per-form cap bounds the damage (200 per hour) and Turnstile raises the cost.
- Turnstile and Cloudflare/Resend are third parties that see form data in transit (named in the privacy notice).
- No account system, so no authentication to attack. Reading enquiries requires the Cloudflare dashboard or `wrangler d1 execute`; protect that login with 2FA.
- No automated dependency scanning is configured.
- Local D1 emulation is SQLite; production D1 is SQLite-compatible but not byte-identical.
