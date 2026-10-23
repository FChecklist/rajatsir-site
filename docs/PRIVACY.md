# Privacy (DPDP-aligned)

The visitor-facing text is on the site at `/privacy` (source: `src/pages/Misc.tsx`).

| Topic | Rule |
|---|---|
| Data stored | Only what the visitor types into the enquiry/appointment form: name, e-mail, phone, institute, role (Faculty-Staff/Student), message, optional date/time/mode; plus consent timestamp, a salted IP hash and creation time. |
| IP address | Never stored. Daily-rotating salted HMAC only (used for rate limiting). |
| Purpose | Replying to the visitor's request. No marketing, no sale, no sharing. |
| Consent | Mandatory unticked checkbox linking to the notice; checked in the browser **and** the server (422 without it). `consent_at` is stored. |
| Retention | 18 months, deleted automatically on each new submission (`purgeOld` in `functions/_lib/db.ts`, tested). |
| Access / correction / export / delete | On request. Operator steps in `docs/DEPLOY-RUNBOOK.md` ("Handling a data request"): look up by e-mail, export as JSON/CSV with `wrangler d1 execute`, delete by e-mail. |
| Processors | Cloudflare (hosting, D1, Turnstile) and Resend (e-mail delivery). Named in the notice. |
| Cookies / tracking | None set by the site. Google Analytics from the original site is **not** loaded (DECISIONS D-04). Turnstile may set a technical cookie while it runs. |
| Children | The audience includes college students (mostly adults). No profiling and no data beyond the form. |
| Breach | If the D1 database or Resend key is exposed: rotate secrets, tell affected people. |
