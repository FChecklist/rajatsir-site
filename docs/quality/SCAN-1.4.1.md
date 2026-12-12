# Personal-data and secret scan, patch 1.4.1 (12 Dec 2026)

Scope: the exact commit of the patch (see the release record in ops-register `releases.csv`). Read-only scan by the P09 session.

| Check | Command (in the repo) | Result |
|---|---|---|
| Live keys and tokens in tracked files | `git grep` for rzp_live/rzp_test keys, sk_live, whsec_ values, AWS key ids, private key blocks, GitHub and Slack tokens | No hits |
| Secret-like literal assignments | `git grep` for KEY/TOKEN/SECRET assigned a long literal string (outside env reads and tests) | No hits |
| Logging of personal data | `grep console.` in `functions/` | No calls. The server writes no console logs. |
| Stored personal fields | `INSERT INTO` in `functions/` | Booking rows (name, mobile, e-mail) in `call_bookings`; enquiries; outbox mail bodies. E-mail and IP are stored as hashes in `email_login_log` (`email_hash`, `ip_hash`). |
| Payment rows | `payment*` and `webhook_log` writes | Not reachable: `/api/verify` and `/api/webhook` now answer 410 (patch 1.4.1). |

Open follow-ups (not blockers for 1.4.1): retention job is off (owner decision, see `docs/DEPLOY-RUNBOOK.md`); the privacy table should list the `ip_hash` line (RS-11 in ops-register `pending.csv`).

Verdict: PASS for the patch. No personal data in logs; no secret in tracked files.
